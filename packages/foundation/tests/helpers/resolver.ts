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
 * A handler as a test adds it. With no `params`, it takes no args. Its
 * `ctx.params` and `ctx.args` are typed from `params`, as for a `Handler`.
 */
export type FakeHandler<ParamNames extends readonly string[]> = Omit<
  Handler<ParamNames>,
  'params'
> & { params?: ParamNames }

/**
 * A resolver that keeps its views, zones and actions in memory. A test adds
 * the handlers that it needs, by the resource and the name. It gives the
 * handler for each count of args, as a resolver finds a handler by its name
 * only, and the core checks the count. It gives `null` for a name that it
 * does not know. `lookupCount` counts the calls to `view`, `zone` and
 * `action`.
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

/**
 * A resolver whose store fails, such as a resource that fails to load. Each
 * lookup rejects with the error that the test gives.
 */
export class FailingResolver implements Resolver {
  #failure: unknown

  constructor(failure: unknown) {
    this.#failure = failure
  }

  async view(_address: ViewAddress): Promise<Handler | null> {
    throw this.#failure
  }

  async zone(_address: ZoneAddress): Promise<Handler | null> {
    throw this.#failure
  }

  async action(_address: ActionAddress): Promise<Handler | null> {
    throw this.#failure
  }
}
