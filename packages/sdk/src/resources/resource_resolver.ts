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
  ResolverContract,
  ViewAddress,
  ZoneAddress,
} from '@usebacklit/foundation/types'

import debug from '../debug.ts'
import type { ResourceLoaders } from '../types/resources.ts'
import { Resource } from './resource.ts'

/**
 * `defineApp` creates this resolver to load resources on demand. Concurrent
 * lookups for the same resource share one import. The resolver caches successful
 * imports for the lifetime of the app and retries failed imports on the next lookup.
 * The constructor throws `InvalidArgumentsException` for invalid entries.
 *
 * @example
 * ```ts
 * const resolver = new ResourceResolver({ invoices: () => import('#backlit/invoices') })
 * const show = await resolver.view({ resource: 'invoices', view: 'show', args: ['7'] })
 * ```
 */
export class ResourceResolver implements ResolverContract {
  /**
   * Resource import functions keyed by resource name.
   */
  #resources: ResourceLoaders

  /**
   * Cache pending and successful imports by resource name.
   */
  #resourcePromises = new Map<string, Promise<Resource>>()

  /**
   * @param resources - Import functions keyed by resource name
   *
   * @example
   * ```ts
   * const resolver = new ResourceResolver({ invoices: () => import('#backlit/invoices') })
   * ```
   */
  constructor(resources: ResourceLoaders) {
    this.#assertResources(resources)
    this.#resources = resources
  }

  /**
   * Validate the resource map at runtime for callers that bypass TypeScript.
   * Each entry must be a function that imports a resource module.
   */
  #assertResources(resources: ResourceLoaders): void {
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
   * Return `null` for an unknown resource. Otherwise, reuse the cached promise
   * or start an import. Remove rejected promises so the next lookup can retry.
   */
  #loadResource(name: string): Promise<Resource> | null {
    /**
     * Ignore inherited properties such as `constructor`.
     */
    const importer = Object.hasOwn(this.#resources, name) ? this.#resources[name] : undefined
    if (importer === undefined) {
      return null
    }

    const cachedPromise = this.#resourcePromises.get(name)
    if (cachedPromise !== undefined) {
      debug('reusing the cached import for resource "%s"', name)
      return cachedPromise
    }

    const resourcePromise = this.#importResource(name, importer).catch((error: unknown) => {
      debug('could not load resource "%s", will retry on the next lookup', name)
      this.#resourcePromises.delete(name)
      throw error
    })
    this.#resourcePromises.set(name, resourcePromise)
    return resourcePromise
  }

  /**
   * Return the resource exported by the module. Throw `RuntimeException`
   * if the default export is missing or the resource name differs from
   * its key in the map.
   */
  async #importResource(name: string, importer: ResourceLoaders[string]): Promise<Resource> {
    debug('importing resource "%s"', name)
    const resourceModule = await importer()

    /**
     * The module does not export its resource as default
     */
    const resource: unknown = resourceModule?.default
    const isResourceMissing = resource === undefined || resource === null
    if (isResourceMissing) {
      throw new RuntimeException(
        `The module registered as "${name}" has no default export. Set the default export to defineResource('${name}')`
      )
    }

    /**
     * The default export must be a `Resource` created with `defineResource()`.
     */
    if (!(resource instanceof Resource)) {
      throw new RuntimeException(
        `The module registered as "${name}" does not export a Resource. Set the default export to defineResource('${name}')`
      )
    }

    /**
     * The resource name starts every address and must match the map key.
     */
    if (resource.name !== name) {
      throw new RuntimeException(
        `The module registered as "${name}" defines the resource "${resource.name}". Use the same name in the resource map and defineResource()`
      )
    }

    debug('resource "%s" is loaded', name)
    return resource
  }

  /**
   * Return the view handler or `null` if the resource or view is missing.
   *
   * @param address - The address of the view
   *
   * @example
   * ```ts
   * const show = await resolver.view({ resource: 'invoices', view: 'show', args: ['7'] })
   * ```
   */
  async view(address: ViewAddress): Promise<Handler | null> {
    const resourcePromise = this.#loadResource(address.resource)
    if (resourcePromise === null) {
      return null
    }

    const resource = await resourcePromise
    return resource.findView(address.view)
  }

  /**
   * Return the zone handler or `null` if the resource or zone is missing.
   *
   * @param address - The address of the zone
   *
   * @example
   * ```ts
   * const payments = await resolver.zone({ resource: 'invoices', zone: 'payments', args: ['7'] })
   * ```
   */
  async zone(address: ZoneAddress): Promise<Handler | null> {
    const resourcePromise = this.#loadResource(address.resource)
    if (resourcePromise === null) {
      return null
    }

    const resource = await resourcePromise
    return resource.findZone(address.zone)
  }

  /**
   * Return the action handler or `null` if the resource or action is missing.
   *
   * @param address - The address of the action
   *
   * @example
   * ```ts
   * const approve = await resolver.action({ resource: 'invoices', action: 'approve', args: ['7'] })
   * ```
   */
  async action(address: ActionAddress): Promise<Handler | null> {
    const resourcePromise = this.#loadResource(address.resource)
    if (resourcePromise === null) {
      return null
    }

    const resource = await resourcePromise
    return resource.findAction(address.action)
  }
}
