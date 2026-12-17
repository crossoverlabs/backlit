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
 * The cookies of one HTTP call: `ctx.http.cookies`. The framework owns the
 * cookies. The jar passes the options of the author to the adapter of the
 * framework, and adds no defaults of its own.
 *
 * The adapter decides what `set` and `delete` do after its framework sent the
 * headers.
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
   * The cookies of the framework, as the adapter maps them
   */
  #adapter: CookiesContract

  /**
   * @param adapter - The cookies of the framework, as the adapter maps them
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
   * The value of a cookie, as the framework reads it, or `null` when the
   * cookie is not set.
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
   * The value of a cookie, as the framework reads it. It throws
   * `E_MISSING_COOKIE` when the cookie is not set.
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
   * Sets a cookie with the options of the author.
   *
   * @param name - The name of the cookie
   * @param value - The value of the cookie
   * @param options - The options of the author. The framework adds its own
   *   defaults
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
   * Deletes a cookie. The `path` and the `domain` must match the ones that
   * set it.
   *
   * @param name - The name of the cookie
   * @param options - The `path` and the `domain` that set the cookie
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
