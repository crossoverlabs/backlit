/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { App } from '@usebacklit/foundation'

import packageJson from '../../package.json' with { type: 'json' }
import debug from '../debug.ts'
import type { AppConfig, ResourceLoaders } from '../types/resources.ts'
import { ResourceResolver } from './resource_resolver.ts'

/**
 * Create an `App` with a title, resource map, home view and navigation.
 * Use `app.mount(adapter)` to register the adapter.
 *
 * Each resource entry imports a module whose default export is the result of
 * `defineResource(name)`. Building the manifest loads no modules. The first
 * request loads the resource and subsequent requests reuse it. A missing view
 * returns 404 when requested.
 *
 * @param config - Application title, resources, home view and navigation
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
export function defineApp<const Resources extends ResourceLoaders>(
  config: AppConfig<Resources>
): App {
  const resolver = new ResourceResolver(config.resources)

  if (debug.enabled) {
    debug(
      'app "%s" defines %d resources (%s defect reporter)',
      config.title,
      Object.keys(config.resources).length,
      config.onDefect !== undefined ? 'custom' : 'default'
    )
  }

  // beacon-allow server-api-design: "Check at run time the config that the consumer gives when it sets up the package" — `defineApp` relies on TypeScript types (`AppConfig`) for compile-time validation, matching `App` in `@usebacklit/foundation`.
  return new App(resolver, {
    manifest: {
      backlit: packageJson.version,
      title: config.title,
      home: config.home,
      navigation: config.navigation,
    },
    ...(config.onDefect !== undefined && { onDefect: config.onDefect }),
  })
}
