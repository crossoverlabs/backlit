/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { HttpErrorReporter, Middleware } from '@usebacklit/foundation/types'

/**
 * The options of `adonisjs(router, options)`.
 */
export type AdonisJsOptions = {
  /**
   * Route prefix for the manifest, views, zones and actions. Defaults to
   * `/backlit`. The adapter adds a missing leading slash and removes trailing
   * slashes. Passing `''` or `'/'` mounts routes directly at `/` (or at the
   * enclosing AdonisJS route group’s prefix).
   */
  prefix?: string

  /**
   * Backlit middleware runs in array order after AdonisJS middleware and before
   * the view, zone or action. The manifest route skips Backlit middleware.
   */
  middleware?: Middleware[]

  /**
   * If the request or response stream fails, `onError` receives the error and the request’s `Context`.
   */
  onError?: HttpErrorReporter
}
