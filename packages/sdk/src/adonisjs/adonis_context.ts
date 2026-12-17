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
 * Return the original AdonisJS `HttpContext` for calls through this adapter.
 * Calls over stdio or through another framework return `null`.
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
// oxlint-disable-next-line backlit/no-top-level-functions -- Each adapter exposes a function to access its typed context. A static-only class violates typescript/no-extraneous-class.
export function adonisContext(ctx: Context): HttpContext | null {
  const raw = ctx.http?.raw
  return raw instanceof HttpContext ? raw : null
}
