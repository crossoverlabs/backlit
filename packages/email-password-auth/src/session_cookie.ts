/*
 * @backlit/email-password-auth
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { CookieJar } from '@backlit/sdk/types'

import type { SessionLifetimes, SessionPayload } from './types.ts'

/**
 * Reads and writes the session cookie through the cookie jar of the host
 * ([[0203]]). The host decides if the cookie is signed or encrypted. The
 * cookie keeps the user id, the token version of the user, and two times:
 * when the session started, and when it ends without a request.
 */
export class SessionCookie {
  /** The name of the cookie. An app has no reason to change it. */
  static readonly NAME = 'backlit_auth'

  /** The lifetimes of a session, in seconds. */
  #lifetimes: SessionLifetimes

  constructor(lifetimes: SessionLifetimes) {
    this.#lifetimes = lifetimes
  }

  /** The current time in seconds since the epoch. */
  #now(): number {
    return Math.floor(Date.now() / 1000)
  }

  /** Whether a parsed cookie value has the shape of a session payload. */
  #isPayload(value: unknown): value is SessionPayload {
    if (typeof value !== 'object' || value === null) {
      return false
    }

    const payload = value as Record<string, unknown>
    return (
      typeof payload.userId === 'string' &&
      typeof payload.tokenVersion === 'string' &&
      typeof payload.issuedAt === 'number' &&
      typeof payload.expiresAt === 'number'
    )
  }

  /**
   * Returns the session from the request, or `undefined` when there is no
   * cookie, when the cookie is not valid, or when the session has ended. A
   * session ends when it had no request for `maxAge`, or `absoluteMaxAge`
   * after login.
   */
  async read(cookies: CookieJar): Promise<SessionPayload | undefined> {
    const value = await cookies.get(SessionCookie.NAME)
    if (value === undefined) {
      return undefined
    }

    let payload: unknown
    try {
      payload = JSON.parse(value)
    } catch {
      return undefined
    }

    if (!this.#isPayload(payload)) {
      return undefined
    }

    const now = this.#now()
    if (payload.expiresAt <= now || payload.issuedAt + this.#lifetimes.absoluteMaxAge <= now) {
      return undefined
    }

    return payload
  }

  /** Starts a new session for a user and writes its cookie. */
  async start(cookies: CookieJar, userId: string, tokenVersion: string): Promise<void> {
    const now = this.#now()
    await this.#write(cookies, {
      userId,
      tokenVersion,
      issuedAt: now,
      expiresAt: now + this.#lifetimes.maxAge,
    })
  }

  /**
   * Renews a session when less than half of `maxAge` remains. The start time
   * stays the same, so `absoluteMaxAge` still applies. Most requests write
   * nothing.
   */
  async renew(cookies: CookieJar, payload: SessionPayload): Promise<void> {
    const now = this.#now()
    if (payload.expiresAt - now >= this.#lifetimes.maxAge / 2) {
      return
    }

    await this.#write(cookies, { ...payload, expiresAt: now + this.#lifetimes.maxAge })
  }

  /** Deletes the session cookie. */
  clear(cookies: CookieJar): void {
    cookies.delete(SessionCookie.NAME, { path: '/' })
  }

  /** Writes the session cookie. The browser keeps it for `maxAge`. */
  async #write(cookies: CookieJar, payload: SessionPayload): Promise<void> {
    await cookies.set(SessionCookie.NAME, JSON.stringify(payload), {
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: this.#lifetimes.maxAge,
    })
  }
}
