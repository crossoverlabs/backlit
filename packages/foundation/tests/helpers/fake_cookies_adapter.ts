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
 * The cookies of a framework, in memory. `get` gives `null` for a cookie that
 * is not set. `set` keeps the value and the options as the jar gives them,
 * and `delete` removes the cookie.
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
