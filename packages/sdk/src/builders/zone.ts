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
import { E_INVALID_ZONE_NAME } from '../errors.ts'
import { KEYWORD, RESOLVE, RESOLVE_FOR } from '../symbols.ts'
import type { RequestContext } from '../request_context.ts'
import type { ExtractStateBindings, Resolvable, StateAtoms, ZoneResolver } from '../types.ts'

/**
 * A part of a view that can be refreshed on its own. The name is how a request
 * asks for it, and the callback is what runs when one does.
 *
 * The class is generic over what its callback produces, so a zone fits wherever
 * that kind of node fits: `ZoneBuilder<StatWidget>` goes into a
 * `Producer<Widget>` slot and `ZoneBuilder<TableNode>` does not. That type
 * parameter belongs to the SDK — the node it resolves to carries none.
 *
 * The state atoms registered on the zone live under the zone's own scope
 * ([[0123]]): inside each keyword's group, their values sit under the zone's
 * name, so changing one requests only this zone. The builder hands itself to
 * its callback, which is how the placement and the parse call reach the
 * bindings.
 */
export class ZoneBuilder<
  Produces extends Block,
  Atoms extends StateAtoms = {},
> implements Resolvable<ZoneNode> {
  /** Identifies the zone within its view, and is how a refresh asks for it. */
  readonly name: string

  /** Runs on each request to build what the zone shows. */
  #resolve: ZoneResolver<Produces, Atoms>

  /** The state atoms registered on this zone, keyed by code-side handles. */
  #atoms: Atoms

  /** The minted bindings, one set per zone, so every placement is one identity. */
  #bindings: ExtractStateBindings<Atoms> | undefined

  /*
   * Puts the type parameter on the instance so two zones differ by what they
   * produce. Without it every ZoneBuilder has the same shape and a
   * table-producing zone would fit into a widget group. Never read, never
   * assigned.
   */
  declare private readonly __produces?: Produces

  /**
   * Takes the zone's name, the callback that fills it, and the state atoms
   * registered on it when there are any.
   */
  constructor(name: string, resolver: ZoneResolver<Produces, Atoms>, atoms?: Atoms) {
    // The name shares a level with view-scope field names inside each
    // keyword's group ([[0124]]), so it keeps to the same alphabet a state
    // field name has.
    if (!/^[A-Za-z0-9_-]+$/.test(name)) {
      throw new E_INVALID_ZONE_NAME([name])
    }

    this.name = name
    this.#resolve = resolver
    this.#atoms = atoms ?? ({} as Atoms)
  }

  /**
   * The registered atoms as bindings, each under this zone's scope
   * ([[0123]]). Builders place a binding and `ctx.parse` reads the whole
   * set. Only registered handles compile, so a state the zone never
   * registered is a type error, not a runtime one.
   */
  get state(): ExtractStateBindings<Atoms> {
    this.#bindings ??= Object.fromEntries(
      Object.entries(this.#atoms).map(([key, atom]) => [key, { atom, zone: this.name }])
    ) as ExtractStateBindings<Atoms>

    return this.#bindings
  }

  /**
   * The keywords this zone's atoms use — where the zone's name appears in
   * the search state, and so the only groups it can collide in ([[0124]]).
   */
  #keywords(): string[] {
    return Object.values(this.#atoms).map((atom) => atom[KEYWORD])
  }

  /**
   * Runs the callback and wraps what it produced in the zone node. The name is
   * registered first, so a duplicate is caught whether or not the callback
   * succeeds.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<ZoneNode> {
    ctx.register(this.name, this.#keywords())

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
      ctx.register(this.name, this.#keywords())
      return undefined
    }

    return this[RESOLVE](ctx)
  }
}

/**
 * Defines a zone from its name and the callback that fills it, with the
 * state atoms registered on it when there are any.
 *
 * ```ts
 * zone('activity', (ctx) => [...])
 * zone('activity', { filters, paginator }, (ctx, zone) => [...])
 * ```
 */
export function zone<Node extends Block>(
  name: string,
  resolver: ZoneResolver<Node>
): ZoneBuilder<Node>
export function zone<Node extends Block, Atoms extends StateAtoms>(
  name: string,
  atoms: Atoms,
  resolver: ZoneResolver<Node, Atoms>
): ZoneBuilder<Node, Atoms>
export function zone<Node extends Block>(
  name: string,
  atomsOrResolver: StateAtoms | ZoneResolver<Node, any>,
  maybeResolver?: ZoneResolver<Node, any>
): ZoneBuilder<Node, any> {
  const [atoms, resolver] =
    typeof atomsOrResolver === 'function'
      ? [undefined, atomsOrResolver]
      : [atomsOrResolver, maybeResolver!]

  return new ZoneBuilder(name, resolver, atoms)
}
