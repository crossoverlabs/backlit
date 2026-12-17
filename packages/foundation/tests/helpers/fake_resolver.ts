/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ActionAddress, Handler, Resolver, ViewAddress, ZoneAddress } from '../../src/types.ts'

/**
 * Infer `ctx.params` and `ctx.args` from the declared parameter names.
 * Omit `params` for handlers that take no arguments.
 */
export type FakeHandler<ParamNames extends readonly string[]> = Omit<
  Handler<ParamNames>,
  'params'
> & { params?: ParamNames }

/**
 * Look up handlers by resource and name. Return `null` for an unknown
 * handler and let `App` check the argument count. `lookupCount` tracks
 * the total number of view, zone and action lookups.
 */
export class FakeResolver implements Resolver {
  lookupCount = 0
  #views = new Map<string, Handler>()
  #zones = new Map<string, Handler>()
  #actions = new Map<string, Handler>()

  addView<const ParamNames extends readonly string[] = []>(
    address: Omit<ViewAddress, 'args'>,
    handler: FakeHandler<ParamNames>
  ) {
    this.#views.set(`${address.resource}.${address.view}`, { params: [], ...handler })
    return this
  }

  addZone<const ParamNames extends readonly string[] = []>(
    address: Omit<ZoneAddress, 'args'>,
    handler: FakeHandler<ParamNames>
  ) {
    this.#zones.set(`${address.resource}.${address.zone}`, { params: [], ...handler })
    return this
  }

  addAction<const ParamNames extends readonly string[] = []>(
    address: Omit<ActionAddress, 'args'>,
    handler: FakeHandler<ParamNames>
  ) {
    this.#actions.set(`${address.resource}.${address.action}`, { params: [], ...handler })
    return this
  }

  async view(address: ViewAddress) {
    this.lookupCount += 1
    return this.#views.get(`${address.resource}.${address.view}`) ?? null
  }

  async zone(address: ZoneAddress) {
    this.lookupCount += 1
    return this.#zones.get(`${address.resource}.${address.zone}`) ?? null
  }

  async action(address: ActionAddress) {
    this.lookupCount += 1
    return this.#actions.get(`${address.resource}.${address.action}`) ?? null
  }
}
