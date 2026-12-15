/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException, RuntimeException } from '@poppinss/exception'
import type {
  ActionAddress,
  Handler,
  Resolver,
  ViewAddress,
  ZoneAddress,
} from '@usebacklit/foundation/types'

import debug from '../debug.ts'
import type { ResourceMap } from '../types/resources.ts'
import type { Resource } from './resource.ts'

/**
 * The resolver of an app over its resources map. It imports the module of a
 * resource the first time that a call needs it, and keeps the resource for
 * the life of the app. A load that fails is not kept, so the next call
 * imports the module again. `defineApp` makes it. It throws
 * `InvalidArgumentsException` when a value of the map is not a function.
 *
 * @example
 * ```ts
 * const resolver = new ResourceMapResolver({ invoices: () => import('#backlit/invoices') })
 * const show = await resolver.view({ resource: 'invoices', view: 'show', args: ['7'] })
 * ```
 */
export class ResourceMapResolver implements Resolver {
  /**
   * The lazy import of the module of each resource, by its name
   */
  #resources: ResourceMap

  /**
   * The load of each resource that a call needed, by its name. A load that
   * runs is kept, so that calls at the same time share one import
   */
  #loads = new Map<string, Promise<Resource>>()

  /**
   * @param resources - The lazy import of the module of each resource, by
   *   its name
   *
   * @example
   * ```ts
   * const resolver = new ResourceMapResolver({ invoices: () => import('#backlit/invoices') })
   * ```
   */
  constructor(resources: ResourceMap) {
    this.#assertResources(resources)
    this.#resources = resources
  }

  /**
   * Checks the resources map at run time, because an app that does not use
   * TypeScript can pass it. It throws `InvalidArgumentsException` when the
   * map is not an object, or when a value of it is not a function.
   */
  #assertResources(resources: ResourceMap): void {
    /**
     * The map is one object
     */
    const isObject =
      typeof resources === 'object' && resources !== null && !Array.isArray(resources)
    if (!isObject) {
      throw new InvalidArgumentsException(
        'Invalid defineApp options. The "resources" option must be an object'
      )
    }

    /**
     * Each value imports the module of a resource
     */
    Object.entries(resources).forEach(([name, importer]) => {
      if (typeof importer !== 'function') {
        throw new InvalidArgumentsException(
          `Invalid defineApp options. The "resources.${name}" option must be a function that imports the resource module, such as "() => import('#backlit/${name}')"`
        )
      }
    })
  }

  /**
   * Gives the load of a resource, or `null` when the map has no resource
   * with the name. It starts the import the first time, and keeps it until
   * it fails.
   */
  #load(name: string): Promise<Resource> | null {
    /**
     * Only an own key of the map is a resource, so a name such as
     * `constructor` is not known
     */
    const importer = Object.hasOwn(this.#resources, name) ? this.#resources[name] : undefined
    if (importer === undefined) {
      return null
    }

    const running = this.#loads.get(name)
    if (running !== undefined) {
      debug('resource "%s" reuses its load', name)
      return running
    }

    const load = this.#import(name, importer).catch((error: unknown) => {
      debug('resource "%s" failed to load, the next call imports it again', name)
      this.#loads.delete(name)
      throw error
    })
    this.#loads.set(name, load)
    return load
  }

  /**
   * Imports the module of a resource, and gives its default export. It
   * throws `RuntimeException` when the module has no default export, or when
   * the name of its resource differs from its key in the map.
   */
  async #import(name: string, importer: ResourceMap[string]): Promise<Resource> {
    debug('resource "%s" loads its module', name)
    const resourceModule = await importer()

    /**
     * The module does not export its resource as default
     */
    const resource: Resource | undefined = resourceModule?.default
    const hasNoDefaultExport = resource === undefined || resource === null
    if (hasNoDefaultExport) {
      throw new RuntimeException(
        `The resource module under "${name}" has no default export. Export its "defineResource('${name}')" as default`
      )
    }

    /**
     * The name of the resource is the first part of each address, so it
     * must be its key in the map
     */
    if (resource.name !== name) {
      throw new RuntimeException(
        `The resource module under "${name}" defines the resource "${resource.name}". Make the key and the name the same`
      )
    }

    debug('resource "%s" is loaded', name)
    return resource
  }

  /**
   * Gives the view of the address, or `null` when the map has no such
   * resource, or the resource has no such view.
   *
   * @param address - The address of the view
   *
   * @example
   * ```ts
   * const show = await resolver.view({ resource: 'invoices', view: 'show', args: ['7'] })
   * ```
   */
  async view(address: ViewAddress): Promise<Handler | null> {
    const load = this.#load(address.resource)
    if (load === null) {
      return null
    }

    const resource = await load
    return resource.findView(address.view)
  }

  /**
   * Gives the zone of the address, or `null` when the map has no such
   * resource, or the resource has no such zone.
   *
   * @param address - The address of the zone
   *
   * @example
   * ```ts
   * const payments = await resolver.zone({ resource: 'invoices', zone: 'payments', args: ['7'] })
   * ```
   */
  async zone(address: ZoneAddress): Promise<Handler | null> {
    const load = this.#load(address.resource)
    if (load === null) {
      return null
    }

    const resource = await load
    return resource.findZone(address.zone)
  }

  /**
   * Gives the action of the address, or `null` when the map has no such
   * resource, or the resource has no such action.
   *
   * @param address - The address of the action
   *
   * @example
   * ```ts
   * const approve = await resolver.action({ resource: 'invoices', action: 'approve', args: ['7'] })
   * ```
   */
  async action(address: ActionAddress): Promise<Handler | null> {
    const load = this.#load(address.resource)
    if (load === null) {
      return null
    }

    const resource = await load
    return resource.findAction(address.action)
  }
}
