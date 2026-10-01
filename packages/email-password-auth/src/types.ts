/*
 * @backlit/email-password-auth
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { AuthUser, ParamNames, RequestKind } from '@backlit/sdk/types'

import type { EmailPasswordAuth } from './email_password_auth.ts'

/**
 * Finds and checks the users of the app. The app owns the users table and the
 * password hashing, so the extension asks the app for both.
 */
export interface UserProvider {
  /** Returns the user with this email, or `null` when there is none. */
  findByEmail(email: string): Promise<AuthUser | null>

  /** Returns the user with this id, or `null` when there is none. */
  findById(id: string): Promise<AuthUser | null>

  /** Returns `true` when the password matches the stored hash of the user. */
  verifyPassword(user: AuthUser, password: string): Promise<boolean>

  /** Returns the id that the session cookie keeps. */
  getId(user: AuthUser): string

  /**
   * Returns a value that changes when the old sessions of the user must end,
   * for example after a password change. A session with another value is not
   * valid.
   */
  getTokenVersion(user: AuthUser): string
}

/**
 * A duration as seconds, or as a string such as `'7d'` or `'12h'`.
 */
export type Duration = number | string

/** The configuration of the extension. */
export type EmailPasswordAuthConfig = {
  /** Finds and checks the users of the app. */
  users: UserProvider

  /** The view that a successful login redirects to. */
  redirect: { resource: string; view: string }

  /** The lifetimes of a session. */
  session?: {
    /**
     * How long a session stays valid without a request. Each request renews
     * it when less than half of it remains. Defaults to `'7d'`.
     */
    maxAge?: Duration

    /**
     * How long a session stays valid after login, even when the user is
     * active. Defaults to `'30d'`.
     */
    absoluteMaxAge?: Duration
  }
}

/** What the session cookie keeps. The times are seconds since the epoch. */
export type SessionPayload = {
  userId: string
  tokenVersion: string
  issuedAt: number
  expiresAt: number
}

/** The lifetimes of a session in seconds, after the defaults apply. */
export type SessionLifetimes = {
  maxAge: number
  absoluteMaxAge: number
}

/** The login payload that the login action validates. */
export type LoginPayload = {
  email: string
  password: string
}

declare module '@backlit/sdk' {
  interface RequestContext<
    Kind extends RequestKind = RequestKind,
    Params extends ParamNames = ParamNames,
    Data = Kind extends 'action' ? unknown : never,
    SearchQuery = Kind extends 'lookup' ? string : never,
  > {
    /**
     * Verifies credentials and starts or ends a session. The middleware of
     * the extension sets it on every request, so a custom login page or
     * action can use it.
     */
    emailPasswordAuth: EmailPasswordAuth
  }
}
