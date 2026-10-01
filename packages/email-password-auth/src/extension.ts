/*
 * @backlit/email-password-auth
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import string from '@poppinss/string'
import type { RequestContext } from '@backlit/sdk'
import { TO_RESPONSE } from '@backlit/sdk/symbols'
import type { BacklitExtension, Middleware, Respondable } from '@backlit/sdk/types'

import { SessionCookie } from './session_cookie.ts'
import { defineAuthResource } from './auth_resource.ts'
import { EmailPasswordAuth } from './email_password_auth.ts'
import type { EmailPasswordAuthConfig } from './types.ts'

/** Wraps a finished protocol response, so a middleware can return it. */
function toRespondable<Answer>(response: Answer) {
  return { [TO_RESPONSE]: () => response } as Respondable
}

/**
 * Runs the extension definition for an `auth` address that the app has not
 * mounted ([[0204]]): the login view, the login action, or the logout action.
 * Returns `undefined` for every other address, and the request continues.
 */
async function serveAuthAddress(
  ctx: RequestContext,
  resource: ReturnType<typeof defineAuthResource>
): Promise<Respondable | undefined> {
  if (ctx.resource !== 'auth') {
    return undefined
  }

  if (ctx.name === 'login' && (ctx.kind === 'view' || ctx.kind === 'zone')) {
    const viewCtx = ctx as RequestContext<'view' | 'zone', readonly []>
    return toRespondable(
      ctx.kind === 'zone' && ctx.zone !== undefined
        ? await resource.loginView.resolveZone(viewCtx, ctx.zone)
        : await resource.loginView.resolve(viewCtx)
    )
  }

  // The action validates the payload itself, so the context is read with the
  // data type of its schema, the same as the kernel does.
  if (ctx.kind === 'action' && (ctx.name === 'login' || ctx.name === 'logout')) {
    const actionCtx = ctx as RequestContext<'action', readonly [], any>
    return toRespondable(
      ctx.name === 'login'
        ? await resource.login.attempt(actionCtx)
        : await resource.logout.attempt(actionCtx)
    )
  }

  return undefined
}

/**
 * Email and password auth for a Backlit app ([[0205]], [[0207]]). The
 * extension contributes one middleware. On every request, it puts
 * `ctx.emailPasswordAuth` on the context and sets `ctx.user` from the session
 * cookie. For an `auth` address that the app has not mounted, it serves the
 * login view, the login action, or the logout action.
 *
 * ```ts
 * defineApp({
 *   extensions: [
 *     emailPasswordAuth({
 *       users,
 *       redirect: { resource: 'dashboard', view: 'overview' },
 *     }),
 *   ],
 *   areas: { ... },
 * })
 * ```
 */
export function emailPasswordAuth(config: EmailPasswordAuthConfig): BacklitExtension {
  const session = new SessionCookie({
    maxAge: string.seconds.parse(config.session?.maxAge ?? '7d'),
    absoluteMaxAge: string.seconds.parse(config.session?.absoluteMaxAge ?? '30d'),
  })
  const resource = defineAuthResource(config)

  const middleware: Middleware = async (ctx, next) => {
    ctx.emailPasswordAuth = new EmailPasswordAuth(ctx, config.users, session)
    await ctx.emailPasswordAuth.authenticate()

    if (!ctx.isMounted) {
      const response = await serveAuthAddress(ctx, resource)
      if (response !== undefined) {
        return response
      }
    }

    return next()
  }

  return () => ({
    name: 'email-password-auth',
    version: '0.0.0',
    middleware: [async () => ({ default: middleware })],
  })
}
