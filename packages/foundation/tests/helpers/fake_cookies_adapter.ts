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
 * Store cookies in memory. Keep the options passed to `set` and `delete`
 * so tests can check which options the cookie jar forwards.
 */
export class FakeCookiesAdapter implements CookiesContract {
  cookies = new Map<string, { value: string; options: CookieOptions }>()
  deleted = new Map<string, DeleteCookieOptions>()

  constructor(initial: Record<string, string> = {}) {
    for (const [name, value] of Object.entries(initial)) {
      this.cookies.set(name, { value, options: {} })
    }
  }

  get(name: string) {
    return this.cookies.get(name)?.value ?? null
  }

  set(name: string, value: string, options: CookieOptions) {
    this.cookies.set(name, { value, options })
  }

  delete(name: string, options: DeleteCookieOptions) {
    this.cookies.delete(name)
    this.deleted.set(name, options)
  }
}
