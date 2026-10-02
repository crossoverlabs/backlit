/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block, ZoneNode } from '@backlit/contract'

import { RESOLVE } from '../symbols.ts'
import { ZoneDefinition } from '../zone_definition.ts'
import type { RequestContext } from '../request_context.ts'
import type { ParamNames, Resolvable } from '../types.ts'

/**
 * One zone embedded in a view or in another zone ([[0208]]). It holds the
 * zone, the args, and what the host adds: an explicit ID and the initial
 * data. It resolves the zone in the same request, so the page needs no
 * second request.
 *
 * The class is generic over what the zone produces, so an embed fits
 * wherever that kind of node fits: `EmbedBuilder<StatWidget>` goes into a
 * `Producer<Widget>` slot and `EmbedBuilder<TableNode>` does not.
 */
export class EmbedBuilder<
  Produces extends Block,
  Initial = undefined,
> implements Resolvable<ZoneNode> {
  /** The embedded zone. */
  #zone: ZoneDefinition<string, string, ParamNames, any, Produces, Initial>

  /** The args for the zone's params, in declared order. */
  #args: string[]

  /** The explicit ID, when the host gave one. It replaces the default ID. */
  #id: string | undefined

  /** The initial data, when the host gave it. It stays in the server process. */
  #initial: Initial | undefined

  /*
   * Puts the type parameter on the instance so two embeds differ by what they
   * produce. Never read, never assigned.
   */
  declare private readonly __produces?: Produces

  constructor(
    zone: ZoneDefinition<string, string, ParamNames, any, Produces, Initial>,
    args: readonly (string | number)[] = []
  ) {
    this.#zone = zone
    this.#args = args.map(String)
  }

  /**
   * Gives the zone data the host already loaded, for this render only. The
   * zone's resolver gets it as its third argument and decides how to use it.
   * A request for the zone itself has no initial data.
   */
  withInitialData(data: Initial): this {
    this.#initial = data
    return this
  }

  /**
   * Gives the zone an explicit ID, which replaces the default ID. Use it when
   * a page embeds the same zone with the same args two times. The ID is the
   * zone's namespace in the URL, so it uses letters, digits, `_` and `-`.
   */
  setId(id: string): this {
    this.#id = ZoneDefinition.checkId(id)
    return this
  }

  /**
   * Resolves the zone in the request that embeds it. The zone gets its own
   * context, for its own params and its own state scope, and no middleware
   * runs for it.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<ZoneNode> {
    const id = this.#id ?? this.#zone.getDefaultId(this.#args)
    return this.#zone.resolve(ctx.forZone(this.#zone, this.#args), id, this.#initial)
  }
}

/**
 * Embeds a zone that a resource defines, with the args for its params. A
 * zone without params takes no args.
 *
 * ```ts
 * embed(todoList, [project.id])
 * embed(revenue)
 * ```
 */
export function embed<Produces extends Block, Initial, Params extends ParamNames>(
  zone: ZoneDefinition<string, string, Params, any, Produces, Initial>,
  ...args: Params extends readonly []
    ? []
    : [values: { readonly [Index in keyof Params]: string | number }]
): EmbedBuilder<Produces, Initial> {
  return new EmbedBuilder(zone, args[0])
}
