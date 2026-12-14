/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { HttpContext } from '@adonisjs/core/http'
import type { Context } from '@usebacklit/foundation'

/**
 * Gives the AdonisJS `HttpContext` of a call that came through the AdonisJS
 * adapter, and `null` for each other call, such as a call over stdio or
 * through another framework.
 *
 * The check uses `instanceof`, so it fails when the app has two copies of
 * `@adonisjs/core`.
 *
 * @param ctx - The context of a Backlit call
 *
 * @example
 * ```ts
 * const request = adonisContext(ctx)?.request
 * ```
 */
// oxlint-disable-next-line backlit/no-top-level-functions -- each adapter subpath exports one function that gives the object of its framework, as the decision on `ctx.http.raw` gives. A class that holds only this method breaks `typescript/no-extraneous-class`.
export function adonisContext(ctx: Context): HttpContext | null {
  const raw = ctx.http?.raw
  return raw instanceof HttpContext ? raw : null
}
