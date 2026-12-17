/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { HttpData } from '../http/http_data.ts'
import { InMemoryCookies } from './in_memory_cookies.ts'

/**
 * Builds HTTP request data for tests. The default request is a GET to
 * `https://example.com/` with no headers, IP address, raw request or body.
 * Each request gets its own in-memory cookie store unless you supply one.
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
   * Overrides to apply to each new instance.
   */
  #overrides: Partial<ConstructorParameters<typeof HttpData>[0]> = {}

  /**
   * Overrides the defaults for subsequent calls to `create()`. If you
   * override the same key twice, the last value wins.
   *
   * @param values - Options to pass to the `HttpData` constructor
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
    this.#overrides = { ...this.#overrides, ...values }
    return this
  }

  /**
   * Creates a new `HttpData` with the configured overrides.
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
      cookies: new InMemoryCookies(),
      bodyparser: { body: async () => undefined },
      raw: undefined,
      ...this.#overrides,
    })
  }
}
