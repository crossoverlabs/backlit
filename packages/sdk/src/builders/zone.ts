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
import type { ViewContext } from '../view_context.ts'
import type { Resolveable, ZoneResolver } from '../types.ts'

/**
 * A part of a view that can be refreshed on its own. The id is how a request
 * asks for it, and the callback is what runs when one does.
 *
 * The class is generic over what its callback produces, so a zone fits wherever
 * that kind of node fits: `ZoneBuilder<StatWidget>` goes into a
 * `Producer<Widget>` slot and `ZoneBuilder<TableNode>` does not. That type
 * parameter belongs to the SDK — the node it resolves to carries none.
 */
export class ZoneBuilder<Produces extends Block> implements Resolveable<ZoneNode> {
  /** Identifies the zone within its view, and is how a refresh asks for it. */
  readonly id: string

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
   * Takes the zone's id and the callback that fills it.
   */
  constructor(id: string, resolver: ZoneResolver<Produces>) {
    this.id = id
    this.#resolve = resolver
  }

  /**
   * Runs the callback and wraps what it produced in the zone node. The id is
   * registered first, so a duplicate is caught whether or not the callback
   * succeeds.
   */
  async [RESOLVE](ctx: ViewContext): Promise<ZoneNode> {
    ctx.register(this.id)

    const produced = await this.#resolve(ctx)
    const nodes = Array.isArray(produced) ? produced : [produced]

    return {
      kind: 'zone',
      id: this.id,
      resource: ctx.resource,
      view: ctx.view,
      // The rest of the address it was produced under. A partial response is a
      // bare zone, so a zone in a row view that did not carry the row could not
      // be refetched — the second request would resolve against another row, or
      // none ([[0093]]).
      ...(ctx.rowId !== undefined && { rowId: ctx.rowId }),
      slots: {
        content: await toNodes(nodes, ctx),
      },
    } satisfies ZoneNode
  }

  /**
   * Answers a partial request. When this is not the zone being asked for, its id
   * is registered anyway, so two zones sharing an id throw on every request
   * rather than only the ones that reach both.
   *
   * That call has to stay inside the branch. `RESOLVE` registers the id on the
   * other path, and registering on both would make a zone a duplicate of itself.
   *
   * It never looks below itself. A zone's content comes from its callback, so no
   * zone can sit under this one, and running the callback to check would cost
   * the very query a partial request exists to avoid.
   */
  async [RESOLVE_FOR](ctx: ViewContext, zoneId: string): Promise<ZoneNode | undefined> {
    if (this.id !== zoneId) {
      ctx.register(this.id)
      return undefined
    }

    return this[RESOLVE](ctx)
  }
}

/**
 * Defines a zone from its id and the callback that fills it.
 */
export function zone<Node extends Block>(id: string, resolver: ZoneResolver<Node>) {
  return new ZoneBuilder<Node>(id, resolver)
}
