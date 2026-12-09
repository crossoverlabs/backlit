/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { CookieOptions, CookiesAdapter, DeleteCookieOptions } from '../types.ts'

/**
 * The cookies of one HTTP call: `ctx.http.cookies`. The framework owns the
 * cookies. The jar passes the options of the author to the adapter of the
 * framework, and adds no defaults of its own.
 *
 * The adapter decides what `set` and `delete` do after its framework sent the
 * headers.
 *
 * ```ts
 * ctx.http.cookies.set('theme', 'dark', { maxAge: 3600 })
 * ctx.http.cookies.get('theme')
 * ctx.http.cookies.delete('theme', { path: '/' })
 * ```
 */
export class CookieJar {
  #adapter: CookiesAdapter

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
   * Sets a cookie with the options of the author.
   */
  set(name: string, value: string, options: CookieOptions = {}): void {
    this.#adapter.set(name, value, options)
  }

  /**
   * Deletes a cookie. The `path` and the `domain` must match the ones that
   * set it.
   */
  delete(name: string, options: DeleteCookieOptions = {}): void {
    this.#adapter.delete(name, options)
  }
}
