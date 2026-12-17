/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'
import type { Manifest } from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }
import type { AppDefinition, ResourceMap } from '../types/resources.ts'

/**
 * Build the title, home view and navigation for `defineApp`. Validate resource
 * names against the map keys without importing modules. Invalid settings throw
 * `InvalidArgumentsException`. View names are checked on request, so an unknown
 * view returns 404.
 *
 * @example
 * ```ts
 * const manifest = new AppManifest({
 *   title: 'Acme admin',
 *   resources: { invoices: () => import('#backlit/invoices') },
 *   home: { resource: 'invoices', view: 'index' },
 *   navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
 * })
 * ```
 */
export class AppManifest<Resources extends ResourceMap> {
  /**
   * Application title.
   */
  #title: string

  /**
   * View shown at the root URL.
   */
  #home: Manifest['home']

  /**
   * Navigation links in display order.
   */
  #navigation: Manifest['navigation']

  /**
   * @param definition - Application title, resources, home view and navigation
   *
   * @example
   * ```ts
   * const manifest = new AppManifest(definition)
   * ```
   */
  constructor(definition: AppDefinition<Resources>) {
    this.#title = this.#assertNonEmptyString(definition.title, 'title')
    this.#home = this.#assertViewEntry(definition.home, 'home', definition.resources)
    this.#navigation = this.#assertNavigation(definition.navigation, definition.resources)
  }

  /**
   * Validate and return the navigation links. Throw `InvalidArgumentsException`
   * if navigation is not an array or a link has an invalid label or view
   * address.
   */
  #assertNavigation(navigation: unknown, resources: ResourceMap): Manifest['navigation'] {
    /**
     * Check the navigation container before validating individual links.
     */
    if (!Array.isArray(navigation)) {
      throw new InvalidArgumentsException(
        'Invalid defineApp options. The "navigation" option must be an array'
      )
    }

    return navigation.map((entry: unknown, index) => {
      const path = `navigation[${index}]`
      return {
        label: this.#assertNonEmptyString(this.#readKey(entry, 'label'), `${path}.label`),
        to: this.#assertViewEntry(this.#readKey(entry, 'to'), `${path}.to`, resources),
      }
    })
  }

  /**
   * Validate and return a view address without parameters. Throw
   * `InvalidArgumentsException` for an unknown resource or a view name that is
   * not a nonempty string.
   */
  #assertViewEntry(entry: unknown, path: string, resources: ResourceMap): Manifest['home'] {
    const resource = this.#readKey(entry, 'resource')

    /**
     * Ignore inherited properties such as `constructor`.
     */
    const isResourceKey = typeof resource === 'string' && Object.hasOwn(resources, resource)
    if (!isResourceKey) {
      throw new InvalidArgumentsException(
        `Invalid defineApp options. The "${path}.resource" option must be a key of "resources"`
      )
    }

    return {
      resource,
      view: this.#assertNonEmptyString(this.#readKey(entry, 'view'), `${path}.view`),
    }
  }

  /**
   * Require a nonempty string. If validation fails, include the full key path
   * in the `InvalidArgumentsException`.
   */
  #assertNonEmptyString(value: unknown, path: string): string {
    const isNonEmptyString = typeof value === 'string' && value !== ''
    if (!isNonEmptyString) {
      throw new InvalidArgumentsException(
        `Invalid defineApp options. The "${path}" option must be a non-empty string`
      )
    }

    return value
  }

  /**
   * Read a property from unvalidated input. Return `undefined` for non-objects
   * so the caller can report the missing property by its full path.
   */
  #readKey(value: unknown, key: string): unknown {
    /**
     * Treat a missing or non-object parent as a missing property.
     */
    const isObject = typeof value === 'object' && value !== null
    if (!isObject) {
      return undefined
    }

    return (value as Record<string, unknown>)[key]
  }

  /**
   * Return the manifest the client reads before its first render.
   *
   * @example
   * ```ts
   * const app = new App(resolver, { manifest: manifest.toJSON() })
   * ```
   */
  toJSON(): Manifest {
    return {
      backlit: packageJson.version,
      title: this.#title,
      home: this.#home,
      navigation: this.#navigation,
    }
  }
}
