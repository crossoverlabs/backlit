/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  HandlerAddress,
  HandlerKind,
  ResolvedHandler,
  ResolverContract,
} from '../../src/types.ts'

/**
 * Look up handlers by kind, resource and name. Return `null` for an unknown
 * handler. `lookupCount` tracks the total number of lookups.
 */
export class InMemoryResolver implements ResolverContract {
  /** Number of lookups, including those that found no handler. */
  lookupCount = 0

  /** Registered handlers grouped by kind, then keyed by resource and name. */
  #handlers = {
    view: new Map<string, ResolvedHandler>(),
    zone: new Map<string, ResolvedHandler>(),
    action: new Map<string, ResolvedHandler>(),
  }

  /**
   * Register a handler for a kind, resource and name.
   *
   * @param kind - Which kind of handler to register
   * @param address - Resource and handler names
   * @param handler - Handler to return for this address
   *
   * @example
   * ```ts
   * resolver.add('view', { resource: 'invoices', name: 'show' }, handler)
   * ```
   */
  add(
    kind: HandlerKind,
    address: Pick<HandlerAddress, 'resource' | 'name'>,
    handler: ResolvedHandler
  ) {
    this.#handlers[kind].set(`${address.resource}.${address.name}`, handler)
    return this
  }

  /**
   * Register a view handler.
   *
   * @param address - Resource and view names
   * @param handler - Handler to return for this address
   *
   * @example
   * ```ts
   * resolver.addView({ resource: 'invoices', name: 'show' }, handler)
   * ```
   */
  addView(address: Pick<HandlerAddress, 'resource' | 'name'>, handler: ResolvedHandler) {
    return this.add('view', address, handler)
  }

  /**
   * Register a zone handler.
   *
   * @param address - Resource and zone names
   * @param handler - Handler to return for this address
   *
   * @example
   * ```ts
   * resolver.addZone({ resource: 'invoices', name: 'payments' }, handler)
   * ```
   */
  addZone(address: Pick<HandlerAddress, 'resource' | 'name'>, handler: ResolvedHandler) {
    return this.add('zone', address, handler)
  }

  /**
   * Register an action handler.
   *
   * @param address - Resource and action names
   * @param handler - Handler to return for this address
   *
   * @example
   * ```ts
   * resolver.addAction({ resource: 'invoices', name: 'approve' }, handler)
   * ```
   */
  addAction(address: Pick<HandlerAddress, 'resource' | 'name'>, handler: ResolvedHandler) {
    return this.add('action', address, handler)
  }

  /**
   * Find the matching handler or return `null` when none is registered.
   *
   * @param address - Address requested by the app
   *
   * @example
   * ```ts
   * await resolver.resolve({ kind: 'view', resource: 'invoices', name: 'show', args: [] })
   * ```
   */
  async resolve(address: HandlerAddress): Promise<ResolvedHandler | null> {
    this.lookupCount += 1
    return this.#handlers[address.kind].get(`${address.resource}.${address.name}`) ?? null
  }
}
