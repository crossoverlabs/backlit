/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException, RuntimeException } from '@poppinss/exception'
import type { Context } from '@usebacklit/foundation'
import type { ZoneNode } from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }
import debug from '../debug.ts'
import { TO_NODE } from '../symbols.ts'
import type { BlockBuilderContract } from '../types/blocks.ts'
import type { EmbedArgs, HandlerContext } from '../types/resources.ts'
import type { ZoneDefinition } from './zone_definition.ts'
import { ZoneResponseAbort } from './zone_response_abort.ts'

/**
 * Builds an embedded `ZoneNode` by running a `ZoneDefinition` with a child
 * context derived via `ctx.child(...)` and optional preloaded `embedData`.
 *
 * Enforces the zone's private-by-default authentication check, bubbles any
 * non-success `BacklitResponse` through `ZoneResponseAbort`, and detects
 * direct or indirect embed cycles per request chain.
 */
export class ZoneEmbedBuilder<
  Params extends readonly string[] = readonly string[],
  EmbedData = undefined,
> implements BlockBuilderContract<ZoneNode> {
  /**
   * Active ancestor zone keys (`${resource}.${name}`) tracked per context to
   * detect direct and indirect cycles without storing internal state on
   * `Context`.
   */
  static #activeZones = new WeakMap<Context, Set<string>>()

  /**
   * The zone definition executed during serialization.
   */
  #zone: ZoneDefinition

  /**
   * Path arguments passed to the zone in declaration order.
   */
  #args: readonly string[]

  /**
   * Optional preloaded data assigned onto `childCtx.embedData`.
   */
  #embedData: unknown

  /**
   * @param zone - The zone definition to embed
   * @param rest - Zone arguments in parameter order and optional preloaded data
   *
   * @example
   * ```ts
   * const embedded = new ZoneEmbedBuilder(payments, ['42'], invoice)
   * ```
   */
  constructor(zone: ZoneDefinition<Params, EmbedData>, ...rest: EmbedArgs<Params, EmbedData>) {
    const [args, embedData] = rest as readonly [(readonly string[])?, unknown?]
    const normalizedArgs = args === undefined ? [] : [...args]

    /**
     * Every zone parameter is required at runtime as well as compile time.
     */
    if (normalizedArgs.length !== zone.params.length) {
      throw new InvalidArgumentsException(
        `Zone "${zone.resource}.${zone.name}" expects ${zone.params.length} argument(s), received ${normalizedArgs.length}`
      )
    }

    this.#zone = zone as unknown as ZoneDefinition
    this.#args = normalizedArgs
    this.#embedData = embedData
  }

  /**
   * Return an independent copy with the same zone, arguments and embed data.
   *
   * @example
   * ```ts
   * const copy = embedded.clone()
   * ```
   */
  clone(): ZoneEmbedBuilder {
    return new ZoneEmbedBuilder(
      this.#zone as unknown as ZoneDefinition<readonly string[], unknown>,
      [...this.#args],
      this.#embedData
    )
  }

  /**
   * Execute the embedded zone against a child context derived from `ctx` and
   * return its protocol `ZoneNode`.
   *
   * @param ctx - The parent request context
   *
   * @example
   * ```ts
   * const node = await embedded[TO_NODE](ctx)
   * ```
   */
  // beacon-allow server-api-design: "turn it into a plain object with `toJSON()` before the package uses it" — Backlit block builders serialize asynchronously with request `Context` via `[TO_NODE](ctx)` rather than synchronous `toJSON()` so embedded zones run against the request context.
  async [TO_NODE](ctx: Context): Promise<ZoneNode> {
    const isPublic = this.#zone.isPublic === true
    const isUnauthorized = !isPublic && ctx.user === undefined

    /**
     * Enforce the same private-by-default authentication check as App.resolve.
     */
    if (isUnauthorized) {
      debug(
        'embedded private zone "%s.%s" requires authentication (401)',
        this.#zone.resource,
        this.#zone.name
      )
      throw new ZoneResponseAbort(`${this.#zone.resource}.${this.#zone.name}`, {
        backlit: packageJson.version,
        type: 'error',
        status: 401,
        message: 'Sign in to see this zone',
      })
    }

    const ancestors = this.#assertNoCycle(ctx)
    const childCtx = this.#createChildContext(ctx, isPublic)
    return await this.#executeZone(childCtx, ancestors)
  }

  /**
   * Return the active ancestor set including this zone, throwing
   * `RuntimeException` when embedding this zone forms a cycle.
   */
  #assertNoCycle(ctx: Context): Set<string> {
    const ancestors = new Set(ZoneEmbedBuilder.#activeZones.get(ctx))

    /**
     * Seed direct zone requests so a zone embedding itself fails immediately.
     */
    if (ctx.kind === 'zone') {
      ancestors.add(`${ctx.resource}.${ctx.name}`)
    }

    const zoneKey = `${this.#zone.resource}.${this.#zone.name}`

    /**
     * Reject direct and indirect embed cycles regardless of arguments.
     */
    if (ancestors.has(zoneKey)) {
      const chain = [...ancestors, zoneKey].join(' -> ')
      debug('circular zone embed detected: %s', chain)
      throw new RuntimeException(
        `Circular zone embed detected for "${zoneKey}" (${chain}). Remove the cycle between embedded zones`
      )
    }

    ancestors.add(zoneKey)
    return ancestors
  }

  /**
   * Derive a child context for the embedded zone, populate its parameter map,
   * and set `childCtx.embedData` when defined.
   */
  #createChildContext(ctx: Context, isPublic: boolean): Context {
    const params = Object.create(null) as Record<string, string>
    this.#zone.params.forEach((name, index) => {
      const value = this.#args[index]
      if (value !== undefined) {
        params[name] = value
      }
    })

    const childCtx = ctx.child({
      kind: 'zone',
      resource: this.#zone.resource,
      name: this.#zone.name,
      args: [...this.#args],
      params,
      isPublic,
    })

    if (this.#embedData !== undefined) {
      childCtx.embedData = this.#embedData
    }

    return childCtx
  }

  /**
   * Execute the embedded zone handler, bubbling any non-success response and
   * returning the resolved `ZoneNode`.
   */
  async #executeZone(childCtx: Context, ancestors: Set<string>): Promise<ZoneNode> {
    ZoneEmbedBuilder.#activeZones.set(childCtx, ancestors)
    debug(
      'embedding zone "%s.%s" (%s)',
      this.#zone.resource,
      this.#zone.name,
      this.#embedData !== undefined ? 'with embedData' : 'without embedData'
    )

    const response = await this.#zone.execute(childCtx as HandlerContext)

    /**
     * Bubble any non-success response up to the enclosing view or zone.
     */
    if (response.type !== 'success') {
      debug(
        'embedded zone "%s.%s" returned non-success %s response (status %d)',
        this.#zone.resource,
        this.#zone.name,
        response.type,
        response.status
      )
      throw new ZoneResponseAbort(`${this.#zone.resource}.${this.#zone.name}`, response)
    }

    const content = response.content ?? []
    const firstNode = content[0]
    const isOwnZoneNode =
      content.length === 1 &&
      firstNode !== undefined &&
      firstNode.kind === 'zone' &&
      firstNode.address.resource === this.#zone.resource &&
      firstNode.address.zone === this.#zone.name

    /**
     * Unwrap the ZoneNode emitted by ZoneDefinition.execute().
     */
    if (isOwnZoneNode) {
      debug('unwrapped zone node for embedded zone "%s.%s"', this.#zone.resource, this.#zone.name)
      return firstNode
    }

    /**
     * Wrap an explicit ctx.success(...) response inside this zone's node.
     */
    debug(
      'wrapped explicit success response in a zone node for embedded zone "%s.%s"',
      this.#zone.resource,
      this.#zone.name
    )
    return {
      kind: 'zone',
      address: {
        resource: this.#zone.resource,
        zone: this.#zone.name,
        ...(this.#args.length > 0 && { args: [...this.#args] }),
      },
      slots: { content },
    }
  }
}
