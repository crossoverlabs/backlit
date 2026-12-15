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
 * A resolver over the resources of a test, as the resolver of an app finds a
 * view, a zone or an action of a resource by its name.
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
