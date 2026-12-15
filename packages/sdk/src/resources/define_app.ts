/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'
import { App } from '@usebacklit/foundation'

import debug from '../debug.ts'
import type { AppDefinition, ResourceMap } from '../types/resources.ts'
import { AppManifest } from './app_manifest.ts'
import { ResourceMapResolver } from './resource_map_resolver.ts'

/**
 * Defines the app: its title, its resources, the view at its root and its
 * navigation. It gives the `App` that an adapter mounts.
 *
 * Each resource is a lazy import of its module, whose default export is its
 * `defineResource(name)`. The app imports a module the first time that a call
 * needs it, and one time only. It builds the manifest with no module loaded.
 *
 * It checks the definition at run time, because an app that does not use
 * TypeScript can pass it. It throws `InvalidArgumentsException` with the key
 * path of a wrong value, such as an empty `title`, a value of `resources`
 * that is not a function, or a `home.resource` that is not a key of
 * `resources`. It does not check that a view exists: a wrong view gives a
 * `404`.
 *
 * @param definition - The title, the resources, the home view and the
 *   navigation of the app
 *
 * @example
 * ```ts
 * export default defineApp({
 *   title: 'Acme admin',
 *   resources: { invoices: () => import('#backlit/invoices') },
 *   home: { resource: 'invoices', view: 'index' },
 *   navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
 * })
 * ```
 */
// oxlint-disable-next-line backlit/no-top-level-functions -- E-011 settles `defineApp` as the name of the factory, as `defineResource`, so it cannot start with `create` or `make`
export function defineApp<const Resources extends ResourceMap>(
  definition: AppDefinition<Resources>
): App {
  /**
   * The definition is one object
   */
  const isObject =
    typeof definition === 'object' && definition !== null && !Array.isArray(definition)
  if (!isObject) {
    throw new InvalidArgumentsException('Invalid defineApp options. The options must be an object')
  }

  const resolver = new ResourceMapResolver(definition.resources)
  const manifest = new AppManifest(definition)
  debug('app "%s" defines %d resources', definition.title, Object.keys(definition.resources).length)

  return new App(resolver, { manifest: manifest.toJSON() })
}
