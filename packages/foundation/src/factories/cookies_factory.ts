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
 * The cookies of a test, in memory. `HttpDataFactory` gives them to each
 * `HttpData` that it makes, so that `get` reads back what `set` wrote, and
 * gives `null` after `delete`. It keeps only the value of a cookie. A test
 * that checks the options of a cookie gives its own `cookies` through
 * `merge`.
 */
export class CookiesFactory implements CookiesContract {
  /**
   * The value of each cookie, by its name
   */
  #values: Map<string, string> = new Map()

  /**
   * Gives the value of a cookie, or `null` when the cookie is not set.
   *
   * @param name - The name of the cookie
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
   * Keeps the value of a cookie. The options do not change what `get` gives.
   *
   * @param name - The name of the cookie
   * @param value - The value of the cookie
   * @param _options - The options of the author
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
   * @param name - The name of the cookie
   * @param _options - The `path` and the `domain` that set the cookie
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
