/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block, ZoneNode } from '@backlit/contract'

import { toNodes } from '../utils.ts'
import { E_INVALID_ZONE_NAME, E_NO_FILTERS } from '../errors.ts'
import type { FilterBar } from '../filter_bar.ts'
import { RESOLVE, RESOLVE_FOR } from '../symbols.ts'
import type { RequestContext } from '../request_context.ts'
import type { FilterBuilderContract, FiltersBinding, Resolvable, ZoneResolver } from '../types.ts'

/**
 * A part of a view that can be refreshed on its own. The name is how a request
 * asks for it, and the callback is what runs when one does.
 *
 * The class is generic over what its callback produces, so a zone fits wherever
 * that kind of node fits: `ZoneBuilder<StatWidget>` goes into a
 * `Producer<Widget>` slot and `ZoneBuilder<TableNode>` does not. That type
 * parameter belongs to the SDK — the node it resolves to carries none.
 *
 * The filters bound to the zone live under the zone's own namespace, so
 * changing one requests only this zone. The builder hands itself to its
 * callback, which is how the placement and the parse call reach the binding.
 */
export class ZoneBuilder<
  Produces extends Block,
  Filters extends readonly FilterBuilderContract<string>[] = readonly [],
> implements Resolvable<ZoneNode> {
  /** Identifies the zone within its view, and is how a refresh asks for it. */
  readonly name: string

  /** Runs on each request to build what the zone shows. */
  #resolve: ZoneResolver<Produces, Filters>

  /** The filter bar bound to this zone, when one was declared. */
  #bar: FilterBar<Filters> | undefined

  /** The minted binding, one per zone, so every placement is one identity. */
  #binding: FiltersBinding<Filters> | undefined

  /*
   * Puts the type parameter on the instance so two zones differ by what they
   * produce. Without it every ZoneBuilder has the same shape and a
   * table-producing zone would fit into a widget group. Never read, never
   * assigned.
   */
  declare private readonly __produces?: Produces

  /**
   * Takes the zone's name, the callback that fills it, and the filter bar
   * bound to it when one was declared.
   */
  constructor(name: string, resolver: ZoneResolver<Produces, Filters>, bar?: FilterBar<Filters>) {
    // The name is the zone's namespace in the query string ([[0111]]), so it
    // keeps to the same alphabet a filter name has.
    if (!/^[A-Za-z0-9_-]+$/.test(name)) {
      throw new E_INVALID_ZONE_NAME([name])
    }

    this.name = name
    this.#resolve = resolver
    this.#bar = bar
  }

  /**
   * The binding: the bar this zone received, under the zone's own namespace.
   * `setFilters` places it and `ctx.parseFilters` reads it. Reading it with
   * nothing bound throws — the code is asking for filters that do not exist.
   */
  get filters(): FiltersBinding<Filters> {
    if (this.#bar === undefined) {
      throw new E_NO_FILTERS([this.name])
    }

    this.#binding ??= { bar: this.#bar, zone: this.name }
    return this.#binding
  }

  /**
   * Runs the callback and wraps what it produced in the zone node. The name is
   * registered first, so a duplicate is caught whether or not the callback
   * succeeds.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<ZoneNode> {
    ctx.register(this.name)

    const produced = await this.#resolve(ctx, this)
    const nodes = Array.isArray(produced) ? produced : [produced]

    return {
      kind: 'zone',
      name: this.name,
      resource: ctx.resource,
      view: ctx.name,
      // The rest of the address it was produced under. A partial is a bare
      // zone, so a zone in a view with params that did not carry its args
      // could not be refetched — the second request would resolve against
      // another record, or none ([[0094]]).
      ...(ctx.args.length > 0 && { args: ctx.args }),
      slots: {
        content: await toNodes(nodes, ctx),
      },
    } satisfies ZoneNode
  }

  /**
   * Resolves a partial request. When this is not the requested zone, its name is
   * registered anyway, so two zones sharing a name throw on every request
   * rather than only the ones that reach both.
   *
   * That call has to stay inside the branch. `RESOLVE` registers the name on
   * the other path, and registering on both would make a zone a duplicate of
   * itself.
   *
   * It never looks below itself. A zone's content comes from its callback, so no
   * zone can sit under this one, and running the callback to check would cost
   * the very query a partial exists to avoid.
   */
  async [RESOLVE_FOR](
    ctx: RequestContext<'view' | 'zone'>,
    zoneName: string
  ): Promise<ZoneNode | undefined> {
    if (this.name !== zoneName) {
      ctx.register(this.name)
      return undefined
    }

    return this[RESOLVE](ctx)
  }
}

/**
 * Defines a zone from its name and the callback that fills it, with the
 * filters bound to it when there are any.
 *
 * ```ts
 * zone('activity', (ctx) => [...])
 * zone('activity', { filters: activityFilters }, (ctx, zone) => [...])
 * ```
 */
export function zone<Node extends Block>(
  name: string,
  resolver: ZoneResolver<Node>
): ZoneBuilder<Node>
export function zone<Node extends Block, Filters extends readonly FilterBuilderContract<string>[]>(
  name: string,
  options: { filters: FilterBar<Filters> },
  resolver: ZoneResolver<Node, Filters>
): ZoneBuilder<Node, Filters>
export function zone<Node extends Block>(
  name: string,
  optionsOrResolver: { filters: FilterBar } | ZoneResolver<Node, any>,
  maybeResolver?: ZoneResolver<Node, any>
): ZoneBuilder<Node, any> {
  const [bar, resolver] =
    typeof optionsOrResolver === 'function'
      ? [undefined, optionsOrResolver]
      : [optionsOrResolver.filters, maybeResolver!]

  return new ZoneBuilder(name, resolver, bar)
}
