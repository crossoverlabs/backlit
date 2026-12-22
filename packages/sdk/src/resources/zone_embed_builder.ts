/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'
import { type Context, HandlerExecutor } from '@usebacklit/foundation'
import type { BacklitResponse, ZoneNode } from '@usebacklit/protocol'

import debug from '../debug.ts'
import { TO_NODE } from '../symbols.ts'
import type { BlockBuilderContract } from '../types/blocks.ts'
import type { EmbedArgs, HandlerContext } from '../types/resources.ts'
import type { ZoneDefinition } from './zone_definition.ts'
import { ZoneResponseAbort } from './zone_response_abort.ts'

/**
 * Builds an embedded `ZoneNode` by verifying on `ctx.zonesReference` that
 * embedding the zone does not form a cycle, then running `ZoneDefinition.render`
 * through `HandlerExecutor.executeChild` (which clones `ctx.zonesReference`
 * onto the child context, attaches optional preloaded `embedData`, enforces the
 * zone's private-by-default authentication check, and maps `ctx.params`).
 *
 * Any `BacklitResponse` returned by `HandlerExecutor` or the zone (including
 * `401`) is bubbled through `ZoneResponseAbort`.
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
   * cycle, render it through `HandlerExecutor.executeChild`, and return its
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

    const executor = new HandlerExecutor<ZoneNode | BacklitResponse>(
      {
        kind: 'zone',
        resource: this.#zone.resource,
        name: this.#zone.name,
        args: [...this.#args],
      },
      {
        isPublic: this.#zone.isPublic,
        params: this.#zone.params,
        execute: (childCtx) => this.#zone.render(childCtx as HandlerContext),
      }
    )

    const result = await executor.executeChild(ctx, {
      ...(this.#embedData !== undefined && { embedData: this.#embedData }),
    })

    /**
     * Bubble any BacklitResponse (including 401 from HandlerExecutor or
     * non-success responses returned by the zone) up to the enclosing view or
     * zone.
     */
    if ('backlit' in result) {
      debug(
        'embedded zone "%s.%s" returned non-success %s response (status %d)',
        this.#zone.resource,
        this.#zone.name,
        result.type,
        result.status
      )
      throw new ZoneResponseAbort(`${this.#zone.resource}.${this.#zone.name}`, result)
    }

    debug('rendered embedded zone "%s.%s"', this.#zone.resource, this.#zone.name)
    return result
  }
}
