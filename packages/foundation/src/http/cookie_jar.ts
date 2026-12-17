/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { E_MISSING_COOKIE } from '../errors.ts'
import type { CookieOptions, CookiesContract, DeleteCookieOptions } from '../types.ts'

/**
 * Read and write cookies through `ctx.http.cookies`. The jar forwards your
 * options to the framework without adding defaults. The adapter determines
 * how `set` and `delete` behave once the response headers have been sent.
 *
 * @example
 * ```ts
 * ctx.http.cookies.set('theme', 'dark', { maxAge: 3600 })
 * ctx.http.cookies.get('theme')
 * ctx.http.cookies.getOrFail('session')
 * ctx.http.cookies.delete('theme', { path: '/' })
 * ```
 */
export class CookieJar implements CookiesContract {
  /**
   * Framework adapter for reading and writing cookies
   */
  #adapter: CookiesContract

  /**
   * @param adapter - Framework adapter for reading and writing cookies
   *
   * @example
   * ```ts
   * const cookies = new CookieJar({ get, set, delete: remove })
   * ```
   */
  constructor(adapter: CookiesContract) {
    this.#adapter = adapter
  }

  /**
   * Return the cookie value or `null` if the cookie is missing.
   *
   * @param name - The name of the cookie
   *
   * @example
   * ```ts
   * const theme = ctx.http.cookies.get('theme') ?? 'light'
   * ```
   */
  get(name: string): string | null {
    return this.#adapter.get(name)
  }

  /**
   * Return the cookie value or throw `E_MISSING_COOKIE` if the cookie is
   * missing.
   *
   * @param name - The name of the cookie
   *
   * @example
   * ```ts
   * const sessionId = ctx.http.cookies.getOrFail('session')
   * ```
   */
  getOrFail(name: string): string {
    const value = this.#adapter.get(name)

    /**
     * The request does not have the cookie
     */
    if (value === null) {
      throw new E_MISSING_COOKIE([name])
    }

    return value
  }

  /**
   * Set a cookie using the framework’s defaults and any supplied options.
   *
   * @param name - The name of the cookie
   * @param value - The value of the cookie
   * @param options - Options that override the framework’s defaults
   *
   * @example
   * ```ts
   * ctx.http.cookies.set('theme', 'dark', { maxAge: 3600 })
   * ```
   */
  set(name: string, value: string, options: CookieOptions = {}): void {
    this.#adapter.set(name, value, options)
  }

  /**
   * Delete the cookie using its original path and domain.
   *
   * @param name - The name of the cookie
   * @param options - Original cookie path and domain
   *
   * @example
   * ```ts
   * ctx.http.cookies.delete('theme', { path: '/' })
   * ```
   */
  delete(name: string, options: DeleteCookieOptions = {}): void {
    this.#adapter.delete(name, options)
  }
}
