/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { CookieOptions, CookiesContract, DeleteCookieOptions } from '../../src/types.ts'

/**
 * Store cookies for one request and keep the options the cookie jar forwards.
 */
export class InMemoryCookies implements CookiesContract {
  /** Current cookie values and options, keyed by name. */
  readonly stored = new Map<string, { value: string; options: CookieOptions }>()

  /** Options passed to the last delete for each cookie name. */
  readonly deleteOptions = new Map<string, DeleteCookieOptions>()

  constructor(initial: Record<string, string> = {}) {
    for (const [name, value] of Object.entries(initial)) {
      this.set(name, value, {})
    }
  }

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
    return this.stored.get(name)?.value ?? null
  }

  /**
   * Stores the value, replacing any previous value for this name.
   *
   * @param name - Cookie name
   * @param value - Cookie value
   * @param options - Options supplied when setting the cookie
   *
   * @example
   * ```ts
   * cookies.set('theme', 'dark', {})
   * ```
   */
  set(name: string, value: string, options: CookieOptions = {}): void {
    this.stored.set(name, { value, options })
  }

  /**
   * Removes a cookie.
   *
   * @param name - Cookie name
   * @param options - Options supplied when deleting the cookie
   *
   * @example
   * ```ts
   * cookies.delete('theme', {})
   * ```
   */
  delete(name: string, options: DeleteCookieOptions = {}): void {
    this.stored.delete(name)
    this.deleteOptions.set(name, options)
  }
}
