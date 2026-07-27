/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Block, ZoneNode } from '@backlit/contract'

import { RESOLVE, RESOLVE_FOR } from '../symbols.ts'
import { resolveProduced } from '../resolver.ts'
import type { ResolveContext } from '../resolve_context.ts'
import type { Resolveable, ZoneResolver } from '../types.ts'

/**
 * Builds a `zone` node: a host ([[0055]]) — identity, and a callback whose
 * result is its slot. It is the unit of independent refresh ([[0021]]).
 *
 * The class is generic over what the callback produces, which is what makes a
 * zone admissible in a family-typed slot ([[0060]]): `ZoneBuilder<StatWidget>`
 * satisfies `Composable<Widget>` and `ZoneBuilder<TableNode>` does not. The type
 * parameter is the SDK's alone — the node it resolves to is plain ([[0061]]).
 *
 * There is no `use*` method here. A zone is its id and its callback, and a
 * constructor argument for each is the whole of it; state (filters, sort,
 * pagination) joins when it lands ([[0022]]).
 */
export class ZoneBuilder<Produces extends Block> implements Resolveable<ZoneNode> {
  readonly id: string
  #resolve: ZoneResolver<Produces>

  /*
   * Ties the type parameter to the instance so two zones differ by what they
   * produce. Without it every ZoneBuilder is structurally identical and a
   * table-producing zone slots into a widget group — the check [[0060]] exists
   * to make. It is never read and never assigned.
   */
  declare private readonly __produces?: Produces

  static create<Node extends Block>(id: string, resolver: ZoneResolver<Node>) {
    return new ZoneBuilder<Node>(id, resolver)
  }

  constructor(id: string, resolver: ZoneResolver<Produces>) {
    this.id = id
    this.#resolve = resolver
  }

  /**
   * Runs the callback and wraps what it made. The id is registered before the
   * callback runs, so a duplicate is caught whether or not producing succeeds.
   */
  async [RESOLVE](ctx: ResolveContext): Promise<ZoneNode> {
    ctx.register(this.id)

    const produced = await this.#resolve(ctx.request)
    const nodes = Array.isArray(produced) ? produced : [produced]

    return {
      kind: 'zone',
      id: this.id,
      // Stamped from the request, so the node is addressable on its own — a
      // partial response has no view wrapper to read it from ([[0061]]).
      resource: ctx.request.resource,
      view: ctx.request.view,
      slots: {
        content: await resolveProduced(nodes, ctx),
      },
    } satisfies ZoneNode
  }

  /**
   * Answers a partial request. A zone registers its id either way — including
   * when it is skipped — so a duplicate surfaces on every request rather than
   * only the ones that happen to reach both zones ([[0056]]).
   *
   * It never descends: a zone's slot is produced, so no zone is below this one,
   * and running the callback to look would cost the query the walk exists to
   * skip.
   */
  async [RESOLVE_FOR](ctx: ResolveContext, zoneId: string): Promise<ZoneNode | undefined> {
    if (this.id !== zoneId) {
      ctx.register(this.id)
      return undefined
    }

    return this[RESOLVE](ctx)
  }
}

export function zone<Node extends Block>(id: string, resolver: ZoneResolver<Node>) {
  return ZoneBuilder.create(id, resolver)
}
