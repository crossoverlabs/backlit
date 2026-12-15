/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { HttpData } from '../http/http_data.ts'
import { CookiesFactory } from './cookies_factory.ts'

/**
 * Makes a ready `HttpData` in a test, so that a test gives only the values
 * that it needs. With no values, it makes a `GET` request to
 * `https://example.com/`, with no headers, no IP, no raw object, cookies in
 * memory, and a body of `undefined`. Each `create()` makes new objects.
 *
 * @example
 * ```ts
 * import { HttpDataFactory } from '@usebacklit/sdk/factories'
 *
 * const http = new HttpDataFactory()
 *   .merge({ method: 'POST', bodyparser: { body: async () => ({ amount: 10 }) } })
 *   .create()
 * ```
 */
export class HttpDataFactory {
  /**
   * The values that the test gave, which replace the defaults
   */
  #values: Partial<ConstructorParameters<typeof HttpData>[0]> = {}

  /**
   * Gives values of the request, in place of the defaults. A later call
   * replaces the values of the same keys, and keeps the other keys.
   *
   * @param values - Any part of what the constructor of `HttpData` takes
   *
   * @example
   * ```ts
   * const factory = new HttpDataFactory().merge({
   *   method: 'POST',
   *   headers: new Headers({ accept: 'application/json' }),
   * })
   * ```
   */
  merge(values: Partial<ConstructorParameters<typeof HttpData>[0]>): this {
    this.#values = { ...this.#values, ...values }
    return this
  }

  /**
   * Makes the `HttpData`, with the values of `merge` over the defaults.
   *
   * @example
   * ```ts
   * const http = new HttpDataFactory().create()
   * http.cookies.set('session', 'abc')
   * ```
   */
  create(): HttpData {
    return new HttpData({
      method: 'GET',
      url: new URL('https://example.com/'),
      headers: new Headers(),
      ip: undefined,
      cookies: new CookiesFactory(),
      bodyparser: { body: async () => undefined },
      raw: undefined,
      ...this.#values,
    })
  }
}
