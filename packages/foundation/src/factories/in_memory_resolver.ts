/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ActionAddress,
  CallAddress,
  Handler,
  ResolverContract,
  ViewAddress,
  ZoneAddress,
} from '../types.ts'

/**
 * Infer `ctx.params` and `ctx.args` from the declared parameter names.
 * Omit `params` for handlers that take no arguments.
 */
type FakeHandler<ParamNames extends readonly string[]> = Omit<Handler<ParamNames>, 'params'> & {
  params?: ParamNames
}

/**
 * Look up handlers by resource and name. Return `null` for an unknown
 * handler and let `App` check the argument count. `lookupCount` tracks
 * the total number of view, zone and action lookups.
 */
export class InMemoryResolver implements ResolverContract {
  /** Number of lookups, including those that found no handler. */
  lookupCount = 0

  /** Registered handlers grouped by kind, then keyed by resource and name. */
  #handlers = {
    view: new Map<string, Handler>(),
    zone: new Map<string, Handler>(),
    action: new Map<string, Handler>(),
  }

  /**
   * Register a handler when the test supplies the kind as data.
   *
   * @param kind - Which kind of handler to register
   * @param address - Resource and handler names
   * @param handler - Handler to return for this address
   *
   * @example
   * ```ts
   * resolver.add(kind, { resource: 'invoices', name: 'show' }, handler)
   * ```
   */
  add<const ParamNames extends readonly string[] = []>(
    kind: CallAddress['kind'],
    address: Pick<CallAddress, 'resource' | 'name'>,
    handler: FakeHandler<ParamNames>
  ) {
    this.#handlers[kind].set(`${address.resource}.${address.name}`, { params: [], ...handler })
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
   * resolver.addView({ resource: 'invoices', view: 'show' }, handler)
   * ```
   */
  addView<const ParamNames extends readonly string[] = []>(
    address: Omit<ViewAddress, 'args'>,
    handler: FakeHandler<ParamNames>
  ) {
    return this.add('view', { resource: address.resource, name: address.view }, handler)
  }

  /**
   * Register a zone handler.
   *
   * @param address - Resource and zone names
   * @param handler - Handler to return for this address
   *
   * @example
   * ```ts
   * resolver.addZone({ resource: 'invoices', zone: 'payments' }, handler)
   * ```
   */
  addZone<const ParamNames extends readonly string[] = []>(
    address: Omit<ZoneAddress, 'args'>,
    handler: FakeHandler<ParamNames>
  ) {
    return this.add('zone', { resource: address.resource, name: address.zone }, handler)
  }

  /**
   * Register an action handler.
   *
   * @param address - Resource and action names
   * @param handler - Handler to return for this address
   *
   * @example
   * ```ts
   * resolver.addAction({ resource: 'invoices', action: 'approve' }, handler)
   * ```
   */
  addAction<const ParamNames extends readonly string[] = []>(
    address: Omit<ActionAddress, 'args'>,
    handler: FakeHandler<ParamNames>
  ) {
    return this.add('action', { resource: address.resource, name: address.action }, handler)
  }

  /**
   * Find the view handler or return `null` when none is registered.
   *
   * @param address - Address requested by the app
   *
   * @example
   * ```ts
   * await resolver.view({ resource: 'invoices', view: 'show', args: [] })
   * ```
   */
  async view(address: ViewAddress) {
    this.lookupCount += 1
    return this.#handlers.view.get(`${address.resource}.${address.view}`) ?? null
  }

  /**
   * Find the zone handler or return `null` when none is registered.
   *
   * @param address - Address requested by the app
   *
   * @example
   * ```ts
   * await resolver.zone({ resource: 'invoices', zone: 'payments', args: [] })
   * ```
   */
  async zone(address: ZoneAddress) {
    this.lookupCount += 1
    return this.#handlers.zone.get(`${address.resource}.${address.zone}`) ?? null
  }

  /**
   * Find the action handler or return `null` when none is registered.
   *
   * @param address - Address requested by the app
   *
   * @example
   * ```ts
   * await resolver.action({ resource: 'invoices', action: 'approve', args: [] })
   * ```
   */
  async action(address: ActionAddress) {
    this.lookupCount += 1
    return this.#handlers.action.get(`${address.resource}.${address.action}`) ?? null
  }
}
