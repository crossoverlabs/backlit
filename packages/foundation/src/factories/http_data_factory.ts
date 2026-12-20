/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { CookiesContract, HttpData } from '../types.ts'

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
 *   .merge({ method: 'POST', body: async () => ({ amount: 10 }) })
 *   .create()
 * ```
 */
export class HttpDataFactory {
  /**
   * Overrides to apply to each new instance.
   */
  #overrides: Partial<HttpData> = {}

  /**
   * Overrides the defaults for subsequent calls to `create()`. If you
   * override the same key twice, the last value wins.
   */
  merge(values: Partial<HttpData>): this {
    this.#overrides = { ...this.#overrides, ...values }
    return this
  }

  /**
   * Creates a new `HttpData` object with the configured overrides.
   */
  create(): HttpData {
    return {
      method: 'GET',
      url: new URL('https://example.com/'),
      headers: new Headers(),
      ip: undefined,
      cookies: this.#createDefaultCookies(),
      body: async () => undefined,
      raw: undefined,
      ...this.#overrides,
    }
  }

  /**
   * Create a fresh in-memory cookie store for one test request.
   */
  #createDefaultCookies(): CookiesContract {
    const stored = new Map<string, string>()
    return {
      get: (name) => stored.get(name) ?? null,
      set: (name, value) => {
        stored.set(name, value)
      },
      delete: (name) => {
        stored.delete(name)
      },
    }
  }
}
