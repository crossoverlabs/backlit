/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { E_HEADERS_SENT } from '../errors.ts'
import type { CookieOptions, CookiesAdapter, DeleteCookieOptions } from '../types.ts'

/**
 * The cookies of one HTTP call: `ctx.http.cookies`. The framework owns the
 * cookies. The jar passes the options of the author to the adapter of the
 * framework, and adds no defaults of its own.
 *
 * `set` and `delete` work until the HTTP kernel locks the jar, before the
 * adapter sends the headers. After that, they throw `E_HEADERS_SENT`.
 *
 * ```ts
 * ctx.http.cookies.set('theme', 'dark', { maxAge: 3600 })
 * ctx.http.cookies.get('theme')
 * ctx.http.cookies.delete('theme', { path: '/' })
 * ```
 */
export class CookieJar {
  #adapter: CookiesAdapter
  #locked = false

  constructor(adapter: CookiesAdapter) {
    this.#adapter = adapter
  }

  /**
   * The value of a cookie, as the framework reads it, or `undefined`.
   */
  get(name: string): string | undefined {
    return this.#adapter.get(name)
  }

  /**
   * Sets a cookie with the options of the author. It throws `E_HEADERS_SENT`
   * after the headers are sent.
   */
  set(name: string, value: string, options: CookieOptions = {}): void {
    if (this.#locked) {
      throw new E_HEADERS_SENT([name])
    }
    this.#adapter.set(name, value, options)
  }

  /**
   * Deletes a cookie. The `path` and the `domain` must match the ones that
   * set it. It throws `E_HEADERS_SENT` after the headers are sent.
   */
  delete(name: string, options: DeleteCookieOptions = {}): void {
    if (this.#locked) {
      throw new E_HEADERS_SENT([name])
    }
    this.#adapter.delete(name, options)
  }

  /**
   * Stops each later change to the cookies. The HTTP kernel calls it before
   * it gives the reply to the adapter.
   */
  lock(): void {
    this.#locked = true
  }
}
