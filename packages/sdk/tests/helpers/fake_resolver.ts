/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Handler, Resolver } from '../../src/main.ts'

/**
 * Test handlers can omit `params` when they take no arguments.
 */
export type FakeHandler = Omit<Handler, 'params'> & { params?: readonly string[] }

/**
 * Keep the views, zones and actions registered by each test in memory.
 */
export class FakeResolver implements Resolver {
  #views = new Map<string, Handler>()
  #zones = new Map<string, Handler>()
  #actions = new Map<string, Handler>()

  addView(address: { resource: string; view: string }, handler: FakeHandler) {
    this.#views.set(`${address.resource}.${address.view}`, { params: [], ...handler })
    return this
  }

  addZone(address: { resource: string; zone: string }, handler: FakeHandler) {
    this.#zones.set(`${address.resource}.${address.zone}`, { params: [], ...handler })
    return this
  }

  addAction(address: { resource: string; action: string }, handler: FakeHandler) {
    this.#actions.set(`${address.resource}.${address.action}`, { params: [], ...handler })
    return this
  }

  /**
   * Register a handler by kind, resource and name.
   */
  add(
    kind: 'view' | 'zone' | 'action',
    address: { resource: string; name: string },
    handler: FakeHandler
  ) {
    const map = kind === 'view' ? this.#views : kind === 'zone' ? this.#zones : this.#actions
    map.set(`${address.resource}.${address.name}`, { params: [], ...handler })
    return this
  }

  async view(address: { resource: string; view: string }) {
    return this.#views.get(`${address.resource}.${address.view}`) ?? null
  }

  async zone(address: { resource: string; zone: string }) {
    return this.#zones.get(`${address.resource}.${address.zone}`) ?? null
  }

  async action(address: { resource: string; action: string }) {
    return this.#actions.get(`${address.resource}.${address.action}`) ?? null
  }
}
