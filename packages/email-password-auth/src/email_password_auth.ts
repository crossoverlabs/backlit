/*
 * @backlit/email-password-auth
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RequestContext } from '@backlit/sdk'
import type { AuthUser } from '@backlit/sdk/types'

import { E_NO_HTTP_REQUEST } from './errors.ts'
import type { UserProvider } from './types.ts'
import type { SessionCookie } from './session_cookie.ts'

/**
 * Email and password auth for one request. The middleware of the extension
 * creates it and puts it on `ctx.emailPasswordAuth`, so a custom login page
 * or action can verify credentials and start or end a session.
 */
export class EmailPasswordAuth {
  /** The request this object works for. */
  #ctx: RequestContext

  /** Finds and checks the users of the app. */
  #users: UserProvider

  /** Reads and writes the session cookie. */
  #session: SessionCookie

  constructor(ctx: RequestContext, users: UserProvider, session: SessionCookie) {
    this.#ctx = ctx
    this.#users = users
    this.#session = session
  }

  /** The cookie jar of the request. A session needs an HTTP request. */
  #cookies() {
    if (this.#ctx.http === undefined) {
      throw new E_NO_HTTP_REQUEST()
    }
    return this.#ctx.http.cookies
  }

  /**
   * Sets `ctx.user` from the session cookie. Nothing happens for a request
   * without HTTP or without a valid session. A session of a user that does
   * not exist, or with an old token version, is deleted. A valid session is
   * renewed when less than half of its lifetime remains.
   */
  async authenticate(): Promise<void> {
    if (this.#ctx.http === undefined) {
      return
    }

    const cookies = this.#ctx.http.cookies
    const payload = await this.#session.read(cookies)
    if (payload === undefined) {
      return
    }

    const user = await this.#users.findById(payload.userId)
    if (user === null || this.#users.getTokenVersion(user) !== payload.tokenVersion) {
      this.#session.clear(cookies)
      return
    }

    this.#ctx.user = user
    await this.#session.renew(cookies, payload)
  }

  /**
   * Returns the user when the email and the password match, or `null`. The
   * result is the same for an unknown email and a wrong password, so a caller
   * cannot find out which emails exist.
   */
  async verify(email: string, password: string): Promise<AuthUser | null> {
    const user = await this.#users.findByEmail(email)
    if (user === null) {
      return null
    }

    return (await this.#users.verifyPassword(user, password)) ? user : null
  }

  /** Starts a session for the user and sets `ctx.user`. */
  async login(user: AuthUser): Promise<void> {
    await this.#session.start(
      this.#cookies(),
      this.#users.getId(user),
      this.#users.getTokenVersion(user)
    )
    this.#ctx.user = user
  }

  /** Ends the session and removes `ctx.user`. */
  logout(): void {
    this.#session.clear(this.#cookies())
    delete this.#ctx.user
  }
}
