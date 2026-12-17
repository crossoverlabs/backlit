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
 * The manifest of an app: its title, the view at its root and its
 * navigation. `defineApp` makes it. It checks the definition at run time,
 * because an app that does not use TypeScript can pass it, and throws
 * `InvalidArgumentsException` for a wrong value. It checks that each
 * resource is a key of the resources map, and loads no resource module. It
 * does not check that a view exists: a wrong view gives a `404`.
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
   * The title of the app
   */
  #title: string

  /**
   * The view that the client renders at its root
   */
  #home: Manifest['home']

  /**
   * The entries of the navigation, in their order
   */
  #navigation: Manifest['navigation']

  /**
   * @param definition - The title, the resources, the home view and the
   *   navigation of the app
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
   * Checks each entry of the navigation, and gives the entries. It throws
   * `InvalidArgumentsException` when the navigation is not an array, or
   * when an entry has a wrong label or view.
   */
  #assertNavigation(navigation: unknown, resources: ResourceMap): Manifest['navigation'] {
    /**
     * The navigation is a list of entries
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
   * Checks the address of a view with no params, and gives it. It throws
   * `InvalidArgumentsException` when its resource is not a key of the
   * resources map, or when its view is not a non-empty string.
   */
  #assertViewEntry(entry: unknown, path: string, resources: ResourceMap): Manifest['home'] {
    const resource = this.#readKey(entry, 'resource')

    /**
     * Only an own key of the map is a resource, so a name such as
     * `constructor` is not known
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
   * Gives a value, or throws `InvalidArgumentsException` when it is not a
   * non-empty string. The message names the value by its key path.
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
   * Reads one key of a value that can be of any type. A value that is not an
   * object has no keys, so the check of the key names the key path.
   */
  #readKey(value: unknown, key: string): unknown {
    /**
     * A value such as `undefined` or a string has no keys to read
     */
    const isObject = typeof value === 'object' && value !== null
    if (!isObject) {
      return undefined
    }

    return (value as Record<string, unknown>)[key]
  }

  /**
   * Gives the manifest that the client gets before its first render.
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
