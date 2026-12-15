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
   * The start of the path of each route. The adapter adds
   * `GET <prefix>/manifest`, `GET <prefix>/views/:resource/:view/*`,
   * `GET <prefix>/zones/:resource/:zone/*` and
   * `POST <prefix>/actions/:resource/:action/*`. Defaults to `/backlit`. The
   * adapter adds a `/` at the start when there is none, and removes each `/`
   * at the end. An empty prefix, such as `''` or `/`, throws
   * `InvalidArgumentsException`.
   */
  prefix?: string

  /**
   * The middleware of each call, in the order of the list. They run after
   * the middleware of the AdonisJS app, and before the view, the zone or the
   * action. The manifest route runs no middleware.
   */
  middleware?: Middleware[]

  /**
   * Gets each error that turns into an `error` response with status `500`,
   * and the context of the call. With no `onError`, the adapter writes the
   * error with the logger of the request.
   */
  onError?: HttpErrorReporter
}
