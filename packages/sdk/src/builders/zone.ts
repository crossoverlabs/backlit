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
import { RESOLVE, RESOLVE_FOR } from '../symbols.ts'
import type { RequestContext } from '../request_context.ts'
import type { Resolvable, ZoneResolver } from '../types.ts'

/**
 * A part of a view that can be refreshed on its own. The name is how a request
 * asks for it, and the callback is what runs when one does.
 *
 * The class is generic over what its callback produces, so a zone fits wherever
 * that kind of node fits: `ZoneBuilder<StatWidget>` goes into a
 * `Producer<Widget>` slot and `ZoneBuilder<TableNode>` does not. That type
 * parameter belongs to the SDK — the node it resolves to carries none.
 */
export class ZoneBuilder<Produces extends Block> implements Resolvable<ZoneNode> {
  /** Identifies the zone within its view, and is how a refresh asks for it. */
  readonly name: string

  /** Runs on each request to build what the zone shows. */
  #resolve: ZoneResolver<Produces>

  /*
   * Puts the type parameter on the instance so two zones differ by what they
   * produce. Without it every ZoneBuilder has the same shape and a
   * table-producing zone would fit into a widget group. Never read, never
   * assigned.
   */
  declare private readonly __produces?: Produces

  /**
   * Takes the zone's name and the callback that fills it.
   */
  constructor(name: string, resolver: ZoneResolver<Produces>) {
    this.name = name
    this.#resolve = resolver
  }

  /**
   * Runs the callback and wraps what it produced in the zone node. The name is
   * registered first, so a duplicate is caught whether or not the callback
   * succeeds.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<ZoneNode> {
    ctx.register(this.name)

    const produced = await this.#resolve(ctx)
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
 * Defines a zone from its name and the callback that fills it.
 */
export function zone<Node extends Block>(name: string, resolver: ZoneResolver<Node>) {
  return new ZoneBuilder<Node>(name, resolver)
}
