/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { HandlerAddress, HandlerKind, ResolvedHandler, ResolverContract } from '../types.ts'

/**
 * Look up handlers by kind, resource and name. Return `null` for an unknown
 * handler.
 */
export class InMemoryResolver implements ResolverContract {
  /** Registered handlers grouped by kind, then keyed by resource and name. */
  #handlers = {
    view: new Map<string, ResolvedHandler>(),
    zone: new Map<string, ResolvedHandler>(),
    action: new Map<string, ResolvedHandler>(),
  }

  /**
   * Register a handler for a kind, resource and name.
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
   */
  addView(address: Pick<HandlerAddress, 'resource' | 'name'>, handler: ResolvedHandler) {
    return this.add('view', address, handler)
  }

  /**
   * Register a zone handler.
   */
  addZone(address: Pick<HandlerAddress, 'resource' | 'name'>, handler: ResolvedHandler) {
    return this.add('zone', address, handler)
  }

  /**
   * Register an action handler.
   */
  addAction(address: Pick<HandlerAddress, 'resource' | 'name'>, handler: ResolvedHandler) {
    return this.add('action', address, handler)
  }

  /**
   * Find the matching handler or return `null` when none is registered.
   */
  async resolve(address: HandlerAddress): Promise<ResolvedHandler | null> {
    return this.#handlers[address.kind].get(`${address.resource}.${address.name}`) ?? null
  }
}
