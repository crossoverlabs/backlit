/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Router } from '@adonisjs/core/http'

import { AdonisJsAdapter } from './adonisjs_adapter.ts'
import type { AdonisJsOptions } from '../types/adonisjs.ts'

export { adonisContext } from './adonis_context.ts'
export { AdonisJsAdapter } from './adonisjs_adapter.ts'
export type { AdonisJsOptions } from '../types/adonisjs.ts'

/**
 * The AdonisJS adapter. `app.mount` gives it the `App`, and it adds the routes
 * of Backlit to the router of the AdonisJS app.
 *
 * @param router - The router of the AdonisJS app
 * @param options - The options of the adapter, such as its prefix and its middleware
 *
 * @example
 * ```ts
 * // start/routes.ts
 * import router from '@adonisjs/core/services/router'
 * import { adonisjs } from '@usebacklit/sdk/adonisjs'
 *
 * app.mount(adonisjs(router, { middleware: [auth] }))
 * ```
 */
// beacon-allow server-code-placement: `app.mount(adonisjs(router))` reads as the name of the framework, and decisions 0066 and 0067 use this form.
export function adonisjs(router: Router, options: AdonisJsOptions = {}): AdonisJsAdapter {
  return new AdonisJsAdapter(router, options)
}
