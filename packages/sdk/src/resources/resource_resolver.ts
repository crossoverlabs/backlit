/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { RuntimeException } from '@poppinss/exception'
import type {
  HandlerAddress,
  ResolvedHandler,
  ResolverContract,
} from '@usebacklit/foundation/types'

import debug from '../debug.ts'
import type { HandlerContext, ResourceLoader, ResourceLoaders } from '../types/resources.ts'
import type { ActionDefinition } from './action_definition.ts'
import { Resource } from './resource.ts'
import type { ViewDefinition } from './view_definition.ts'
import type { ZoneDefinition } from './zone_definition.ts'

/**
 * `defineApp` creates this resolver to load resources on demand. Concurrent
 * lookups for the same resource share one import. The resolver caches successful
 * imports for the lifetime of the app and retries failed imports on the next lookup.
 *
 * @example
 * ```ts
 * const resolver = new ResourceResolver({ invoices: () => import('#backlit/invoices') })
 * const show = await resolver.resolve({ kind: 'view', resource: 'invoices', name: 'show', args: ['7'] })
 * ```
 */
export class ResourceResolver implements ResolverContract {
  /**
   * Resource import functions keyed by resource name.
   */
  #resources: Map<string, ResourceLoader>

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
    this.#resources = new Map(Object.entries(resources))
  }

  /**
   * Return `null` for an unknown resource. Otherwise, reuse the cached promise
   * or start an import. Remove rejected promises so the next lookup can retry.
   */
  #loadResource(name: string): Promise<Resource> | null {
    const importer = this.#resources.get(name)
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
   * if the default export is not a `Resource` or the resource name differs
   * from its key in the map.
   */
  async #importResource(name: string, importer: ResourceLoader): Promise<Resource> {
    debug('importing resource "%s"', name)
    const resourceModule = await importer()
    const resource: unknown = resourceModule?.default

    /**
     * The default export must be a `Resource` created with `defineResource()`.
     */
    if (!(resource instanceof Resource)) {
      throw new RuntimeException(
        `The module registered as "${name}" must export a Resource as its default export. Set the default export to defineResource('${name}')`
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
   * Look up a view, zone or action definition on the loaded resource.
   */
  #findDefinition(
    resource: Resource,
    address: HandlerAddress
  ): ViewDefinition | ZoneDefinition | ActionDefinition | null {
    if (address.kind === 'view') {
      return resource.findView(address.name)
    }
    if (address.kind === 'zone') {
      return resource.findZone(address.name)
    }
    return resource.findAction(address.name)
  }

  /**
   * Map arguments to parameter names. A null prototype lets handlers use
   * `__proto__` as a parameter and keeps undeclared names such as
   * `constructor` undefined.
   */
  #paramsOf(paramNames: readonly string[], args: string[]): Record<string, string> {
    const params = Object.create(null) as Record<string, string>
    args.forEach((value, index) => {
      const name = paramNames[index]
      if (name !== undefined) {
        params[name] = value
      }
    })
    return params
  }

  /**
   * Return the matched handler or `null` if the resource, definition or
   * argument count does not match.
   *
   * @param address - The address of the view, zone or action
   *
   * @example
   * ```ts
   * const show = await resolver.resolve({
   *   kind: 'view',
   *   resource: 'invoices',
   *   name: 'show',
   *   args: ['7'],
   * })
   * ```
   */
  async resolve(address: HandlerAddress): Promise<ResolvedHandler | null> {
    const resourcePromise = this.#loadResource(address.resource)
    if (resourcePromise === null) {
      return null
    }

    const resource = await resourcePromise
    const definition = this.#findDefinition(resource, address)
    if (definition === null) {
      return null
    }

    /**
     * Every parameter is required. Reject both missing and extra arguments.
     */
    if (definition.params.length !== address.args.length) {
      debug(
        '%s "%s.%s" argument count mismatch (expected %d, received %d)',
        address.kind,
        address.resource,
        address.name,
        definition.params.length,
        address.args.length
      )
      return null
    }

    return {
      isPublic: definition.isPublic,
      execute: (ctx, input) => {
        ctx.params = this.#paramsOf(definition.params, address.args)
        return definition.execute(ctx as HandlerContext, input)
      },
    }
  }
}
