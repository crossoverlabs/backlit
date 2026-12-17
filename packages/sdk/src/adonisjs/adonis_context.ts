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
 * Return the AdonisJS `HttpContext` for requests handled by this adapter.
 * Return `null` for other frameworks and for standard input and output.
 *
 * The check uses `instanceof`, so it fails when the app has two copies of
 * `@adonisjs/core`.
 *
 * @param ctx - The Backlit `Context` passed to the handler or middleware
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
