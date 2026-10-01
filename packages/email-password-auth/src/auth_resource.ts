/*
 * @backlit/email-password-auth
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import { blocks, defineResource, fields } from '@backlit/sdk'

import type { EmailPasswordAuthConfig, LoginPayload } from './types.ts'

/** The message for a wrong email and for a wrong password. It is the same for both. */
const WRONG_CREDENTIALS = 'Email or password is not correct.'

/**
 * Validates the login payload: an email and a password, both non-empty
 * strings. A missing value is an issue on its field, so the form shows it
 * next to the input.
 */
const loginSchema: StandardSchemaV1<LoginPayload, LoginPayload> = {
  '~standard': {
    version: 1,
    vendor: 'backlit.email-password-auth',
    validate(value) {
      const input = (typeof value === 'object' && value !== null ? value : {}) as Record<
        string,
        unknown
      >
      const issues: StandardSchemaV1.Issue[] = []

      if (typeof input.email !== 'string' || input.email.trim() === '') {
        issues.push({ message: 'Enter your email.', path: ['email'] })
      }
      if (typeof input.password !== 'string' || input.password === '') {
        issues.push({ message: 'Enter your password.', path: ['password'] })
      }

      if (issues.length > 0) {
        return { issues }
      }

      return {
        value: { email: (input.email as string).trim(), password: input.password as string },
      }
    },
  },
}

/** Accepts any payload. The logout action reads nothing from it. */
const emptySchema: StandardSchemaV1<Record<string, unknown>, Record<string, unknown>> = {
  '~standard': {
    version: 1,
    vendor: 'backlit.email-password-auth',
    validate: () => ({ value: {} }),
  },
}

/**
 * Defines the `auth` resource of the extension: the login view, the login
 * action, and the logout action. The app does not register this resource.
 * The middleware of the extension runs these definitions for an `auth`
 * address that the app has not mounted, so the app can mount its own login
 * view or action and replace one of them.
 */
export function defineAuthResource(config: EmailPasswordAuthConfig) {
  const auth = defineResource('auth', [
    fields.text('email', { label: 'Email', format: 'email' }),
    fields.text('password', { label: 'Password', format: 'secret' }),
  ])

  const login = auth
    .action('login', loginSchema)
    .public()
    .use(async (ctx) => {
      const user = await ctx.emailPasswordAuth.verify(ctx.data.email, ctx.data.password)
      if (user === null) {
        return ctx.fail(WRONG_CREDENTIALS)
      }

      await ctx.emailPasswordAuth.login(user)
      return ctx.redirectTo(config.redirect)
    })

  const logout = auth
    .action('logout', emptySchema)
    .public()
    .use((ctx) => {
      ctx.emailPasswordAuth.logout()
      return ctx.redirectTo({ resource: 'auth', view: 'login' })
    })

  const loginView = auth
    .view('login')
    .public()
    .use((_, view) => {
      view.setTitle('Log in')

      const form = blocks.form(login)
      return form
        .setContent([blocks.panel([form.fields(auth.get('email'), auth.get('password'))])])
        .setSubmitAction({ label: 'Log in' })
    })

  return { loginView, login, logout }
}
