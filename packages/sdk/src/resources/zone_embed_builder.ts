/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException, RuntimeException } from '@poppinss/exception'
import { type Context, HandlerExecutor, isStream } from '@usebacklit/foundation'
import type { ZoneNode } from '@usebacklit/protocol'

import debug from '../debug.ts'
import { TO_NODE } from '../symbols.ts'
import type { BlockBuilderContract } from '../types/blocks.ts'
import type { EmbedArgs, HandlerContext } from '../types/resources.ts'
import type { ZoneDefinition } from './zone_definition.ts'
import { ZoneResponseAbort } from './zone_response_abort.ts'

/**
 * Builds an embedded `ZoneNode` by verifying on `ctx.zonesReference` that
 * embedding the zone does not form a cycle, then running its `ZoneDefinition`
 * through `HandlerExecutor.executeChild` (which clones `ctx.zonesReference`
 * onto the child context, attaches optional preloaded `embedData`, enforces the
 * zone's private-by-default authentication check, and maps `ctx.params`).
 *
 * Any non-success `BacklitResponse` (including `401`) is bubbled through
 * `ZoneResponseAbort`.
 */
export class ZoneEmbedBuilder<
  Params extends readonly string[] = readonly string[],
  EmbedData = undefined,
> implements BlockBuilderContract<ZoneNode> {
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
   * Verify on `ctx.zonesReference` that embedding this zone does not form a
   * cycle, execute it through `HandlerExecutor.executeChild`, and return its
   * protocol `ZoneNode`.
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
    /**
     * Reject direct and indirect circular embeds before creating a child context.
     */
    ctx.zonesReference.assertNotCircular(this.#zone.resource, this.#zone.name)

    const executor = new HandlerExecutor(
      {
        kind: 'zone',
        resource: this.#zone.resource,
        name: this.#zone.name,
        args: [...this.#args],
      },
      {
        isPublic: this.#zone.isPublic,
        params: this.#zone.params,
        execute: (childCtx) => this.#zone.execute(childCtx as HandlerContext),
      }
    )

    const result = await executor.executeChild(ctx, {
      ...(this.#embedData !== undefined && { embedData: this.#embedData }),
    })

    /**
     * Embedded zones return a single BacklitResponse rather than a stream.
     */
    if (isStream(result)) {
      throw new RuntimeException(
        `Embedded zone "${this.#zone.resource}.${this.#zone.name}" returned a stream. Return block builders or a single Backlit response instead`
      )
    }

    /**
     * Bubble any non-success response (including 401 from HandlerExecutor) up
     * to the enclosing view or zone.
     */
    if (result.type !== 'success') {
      debug(
        'embedded zone "%s.%s" returned non-success %s response (status %d)',
        this.#zone.resource,
        this.#zone.name,
        result.type,
        result.status
      )
      throw new ZoneResponseAbort(`${this.#zone.resource}.${this.#zone.name}`, result)
    }

    const content = result.content ?? []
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
