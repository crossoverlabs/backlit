/*
 * @backlit/email-password-auth
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { blocks, defineApp, defineResource, HttpRequest } from '@backlit/sdk'
import type { AuthUser, CookieJar, CookieOptions, ResourceLoader } from '@backlit/sdk/types'

import { emailPasswordAuth } from '../src/extension.ts'
import type { EmailPasswordAuthConfig, SessionPayload, UserProvider } from '../src/types.ts'

/** One user of the specs. The password is kept as plain text, which only a spec does. */
type SpecUser = { id: string; email: string; password: string; version: string }

declare module '@backlit/sdk/types' {
  interface AuthUser {
    id: string
    email: string
  }
}

/** A user provider over an array, the way an app reads its users table. */
export function makeUsers(users: SpecUser[]): UserProvider {
  const find = (predicate: (user: SpecUser) => boolean) => users.find(predicate) ?? null

  return {
    findByEmail: async (email) => find((user) => user.email === email),
    findById: async (id) => find((user) => user.id === id),
    verifyPassword: async (user, password) => (user as SpecUser).password === password,
    getId: (user) => user.id,
    getTokenVersion: (user) => (user as SpecUser).version,
  }
}

/** The user every spec signs in as. */
export const ADA: SpecUser = {
  id: '1',
  email: 'ada@example.com',
  password: 'secret',
  version: 'v1',
}

/** One write the memory jar recorded. */
export type JarWrite =
  | { kind: 'set'; name: string; value: string; options?: CookieOptions }
  | { kind: 'delete'; name: string; options?: CookieOptions }

/**
 * An HTTP request with an in-memory cookie jar. The jar reads the given
 * cookies and records every write, so a spec reads what the extension wrote.
 */
export function makeHttp(cookies: Record<string, string> = {}) {
  const writes: JarWrite[] = []
  const jar: CookieJar = {
    get: async (name) => cookies[name],
    set: async (name, value, options) => {
      writes.push({ kind: 'set', name, value, ...(options && { options }) })
    },
    delete: (name, options) => {
      writes.push({ kind: 'delete', name, ...(options && { options }) })
    },
  }

  const http = new HttpRequest({
    query: () => ({}),
    headers: () => ({}),
    json: async () => ({}),
    formdata: async () => new FormData(),
    cookies: jar,
  })

  return { http, writes }
}

/** The current time in seconds since the epoch. */
export function now(): number {
  return Math.floor(Date.now() / 1000)
}

/** A session cookie value for a user, with the given times. */
export function sessionOf(user: SpecUser, times: { issuedAt: number; expiresAt: number }) {
  const payload: SessionPayload = { userId: user.id, tokenVersion: user.version, ...times }
  return { backlit_auth: JSON.stringify(payload) }
}

/**
 * An app with the extension installed and one private view, `dashboard/overview`,
 * that shows the email of the signed-in user. More resources can be added,
 * for example an `auth` resource of the app.
 */
export function makeApp(
  config: Partial<EmailPasswordAuthConfig> = {},
  resources: Record<string, ResourceLoader> = {}
) {
  const dashboard = defineResource('dashboard', [])
  dashboard.view('overview').use((ctx, view) => {
    view.setTitle((ctx.user as AuthUser | undefined)?.email ?? 'nobody')
    return blocks.callout('Welcome.')
  })

  return defineApp({
    extensions: [
      emailPasswordAuth({
        users: makeUsers([ADA]),
        redirect: { resource: 'dashboard', view: 'overview' },
        ...config,
      }),
    ],
    areas: {
      main: {
        label: 'Main',
        resources: { dashboard: async () => ({ default: dashboard }), ...resources },
        navigation: [],
      },
    },
  })
}
