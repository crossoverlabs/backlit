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
 * Create an `App` with a title, resource map, home view and navigation.
 * Use `app.mount(adapter)` to register the adapter.
 *
 * Each resource entry imports a module whose default export is the result of
 * `defineResource(name)`. Building the manifest loads no modules. The first
 * request loads the resource and subsequent requests reuse it.
 *
 * Invalid options throw `InvalidArgumentsException` with the key path. Examples
 * include an empty title, a resource entry that is not a function or an unknown
 * `home.resource`. A missing view returns 404 when requested.
 *
 * @param definition - Application title, resources, home view and navigation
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
   * Validate the definition before reading its properties.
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
