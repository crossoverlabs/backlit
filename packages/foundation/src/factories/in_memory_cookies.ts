/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { CookieOptions, CookiesContract, DeleteCookieOptions } from '../types.ts'

/**
 * Stores cookie values in memory for one test request. To test cookie
 * options, pass a custom adapter to `HttpDataFactory.merge({ cookies })`.
 */
export class InMemoryCookies implements CookiesContract {
  /**
   * Cookie values keyed by name.
   */
  #values: Map<string, string> = new Map()

  /**
   * Returns the cookie value or `null` if the cookie is absent.
   *
   * @param name - Cookie name
   *
   * @example
   * ```ts
   * const theme = cookies.get('theme')
   * ```
   */
  get(name: string): string | null {
    return this.#values.get(name) ?? null
  }

  /**
   * Stores the value, replacing any previous value for this name.
   *
   * @param name - Cookie name
   * @param value - Cookie value
   * @param _options - Ignored by the in-memory store
   *
   * @example
   * ```ts
   * cookies.set('theme', 'dark', {})
   * ```
   */
  set(name: string, value: string, _options: CookieOptions): void {
    this.#values.set(name, value)
  }

  /**
   * Removes a cookie.
   *
   * @param name - Cookie name
   * @param _options - Ignored by the in-memory store
   *
   * @example
   * ```ts
   * cookies.delete('theme', {})
   * ```
   */
  delete(name: string, _options: DeleteCookieOptions): void {
    this.#values.delete(name)
  }
}
