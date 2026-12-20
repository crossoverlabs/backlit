/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { CookiesContract } from '../types.ts'

/**
 * In-memory cookie store for tests.
 */
export class InMemoryCookies implements CookiesContract {
  #cookies = new Map<string, string>()

  constructor(initial: Record<string, string> = {}) {
    for (const [name, value] of Object.entries(initial)) {
      this.#cookies.set(name, value)
    }
  }

  /**
   * Return the cookie value or `null` if the cookie is absent.
   */
  get(name: string): string | null {
    return this.#cookies.get(name) ?? null
  }

  /**
   * Store the value, replacing any previous value for this name.
   */
  set(name: string, value: string): void {
    this.#cookies.set(name, value)
  }

  /**
   * Remove a cookie.
   */
  delete(name: string): void {
    this.#cookies.delete(name)
  }
}
