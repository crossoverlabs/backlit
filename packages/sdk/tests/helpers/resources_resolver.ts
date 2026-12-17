/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Resolver, Resource } from '../../src/main.ts'

/**
 * Find a view, zone or action by name in the supplied resources.
 */
export class ResourcesResolver implements Resolver {
  #resources: Map<string, Resource>

  constructor(resources: Resource[]) {
    this.#resources = new Map(resources.map((resource) => [resource.name, resource]))
  }

  async view(address: { resource: string; view: string }) {
    return this.#resources.get(address.resource)?.findView(address.view) ?? null
  }

  async zone(address: { resource: string; zone: string }) {
    return this.#resources.get(address.resource)?.findZone(address.zone) ?? null
  }

  async action(address: { resource: string; action: string }) {
    return this.#resources.get(address.resource)?.findAction(address.action) ?? null
  }
}
