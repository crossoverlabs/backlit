/*
 * @backlit/hono
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { Hono } from 'hono'
import type { Context } from 'hono'
import type { App } from '@backlit/sdk'
import type { ErrorResponse } from '@backlit/contract'
import type { CookieJar } from '@backlit/sdk/types'
import { HttpRequest, parseSearchParams } from '@backlit/sdk'
import { deleteCookie, getCookie, getSignedCookie, setCookie, setSignedCookie } from 'hono/cookie'

/** The options of the Backlit route mounts. */
export type BacklitRoutesOptions = {
  /**
   * The secret that signs the cookies of the cookie jar ([[0203]]). Hono
   * takes the secret on each call, not once for the app. Without it, the jar
   * reads and writes plain cookies.
   */
  cookieSecret?: string
}

/**
 * Reads the address tail from the raw path ([[0094]]): the segments after the
 * named prefix, each URL-decoded. The adapter never interprets them — the
 * kernel zips them against the declaration it finds.
 *
 * The tail must come from the raw path, not from the matched param: Hono
 * decodes params before a handler sees them, and a decoded tail is ambiguous —
 * an arg that contains an encoded slash reads as two segments. The raw path
 * keeps each segment's encoding, so the split runs first and the decode runs
 * for each segment on its own.
 */
function tailOf(c: Context, prefix: string[]): string[] {
  const marker = `/${prefix.join('/')}/`
  const start = c.req.path.indexOf(marker)

  if (start === -1) {
    return []
  }

  return c.req.path
    .slice(start + marker.length)
    .split('/')
    .filter((segment) => segment !== '')
    .map(decodeURIComponent)
}

/**
 * Builds the cookie jar from Hono's cookie helpers ([[0203]]). With a secret,
 * the jar signs and verifies each cookie, and a cookie with a signature that
 * is not valid reads as `undefined`. Without a secret, the cookies are plain.
 *
 * Hono adds each write to the response that the route sends next.
 */
function toCookieJar(c: Context, secret: string | undefined): CookieJar {
  return {
    async get(name) {
      if (secret === undefined) {
        return getCookie(c, name)
      }

      const value = await getSignedCookie(c, secret, name)
      return value === false ? undefined : value
    },
    async set(name, value, options) {
      if (secret === undefined) {
        setCookie(c, name, value, options)
        return
      }

      await setSignedCookie(c, name, value, secret, options)
    },
    delete(name, options) {
      deleteCookie(c, name, options)
    },
  }
}

/**
 * Builds the transport request from what Hono already parsed ([[0101]]).
 * Every accessor is lazy: nothing is read until a middleware asks.
 */
function toHttpRequest(c: Context, options: BacklitRoutesOptions): HttpRequest {
  return new HttpRequest({
    query: () => c.req.query(),
    headers: () => c.req.header(),
    json: () => c.req.json(),
    formdata: () => c.req.formData(),
    cookies: toCookieJar(c, options.cookieSecret),
  })
}

/**
 * The route mounts for one Backlit app ([[0101]], [[0109]]): the manifest,
 * actions, lookups, zones, and views. Each route parses the
 * address parts, builds the transport request, makes one app call, and
 * serializes the response with its status. The address checks and the
 * not-found responses live in the kernel.
 *
 * The host mounts the result where its URL scheme wants it ([[0023]],
 * [[0044]]):
 *
 * ```ts
 * server.route('/api', backlitRoutes(app, { cookieSecret: env.COOKIE_SECRET }))
 * ```
 */
export function backlitRoutes(app: App<any>, options: BacklitRoutesOptions = {}): Hono {
  const routes = new Hono()

  // The app returns the manifest without loading a resource. It is not a
  // protocol response, so it is the one bare payload.
  routes.get('/manifest', (c) => c.json(app.toManifest()))

  // The action has its own URL segment. This prevents an action name from
  // being read as a view name. The final URL segments contain the ordered
  // args.
  //
  // Reading the body stays here: the framework parses it, and a body it
  // cannot read is the adapter's `E_INVALID_BODY` with status 400 ([[0107]]).
  // Everything after that is one app call.
  routes.post('/:resource/actions/:action/:tail{.*}?', async (c) => {
    const payload = await c.req.json<unknown>().catch(() => undefined)
    if (payload === undefined) {
      const response: ErrorResponse = { kind: 'error', status: 400, code: 'E_INVALID_BODY' }
      return c.json(response, response.status)
    }

    const { resource, action } = c.req.param()
    const response = await app.handleAction(
      resource,
      action,
      payload,
      tailOf(c, [resource, 'actions', action]),
      { http: toHttpRequest(c, options) }
    )
    return c.json(response, response.status)
  })

  // One lookup, requested with a search query and the args for its params
  // ([[0099]], [[0154]]). It sits under a segment of its own for the reason
  // an action does: its name can never be read as a view's. This route must
  // register before the view route — both are GETs, and to the view pattern
  // `/customers/lookups/picker` reads as a view named "lookups".
  //
  // The args are the address tail, the same as a view's. The search query
  // is in the query string. An absent one is the empty ask — a picker opened
  // before typing, or a closed list — and the resolver returns a response
  // for it too.
  routes.get('/:resource/lookups/:lookup/:tail{.*}?', async (c) => {
    const { resource, lookup } = c.req.param()
    const args = tailOf(c, [resource, 'lookups', lookup])
    const response = await app.handleLookup(
      resource,
      lookup,
      c.req.query('searchQuery') ?? '',
      args,
      { http: toHttpRequest(c, options) }
    )
    return c.json(response, response.status)
  })

  // One zone, addressed by resource, zone name and the args tail ([[0208]]).
  // It sits under a segment of its own for the reason a lookup does, and it
  // registers before the view route for the same reason. The zone ID is not
  // part of the address, so it travels in `X-Backlit-Zone-Id`. The page's
  // search state is in the query string, and the zone reads its own
  // namespace from it.
  routes.get('/:resource/zones/:zone/:tail{.*}?', async (c) => {
    const { resource, zone } = c.req.param()
    const response = await app.renderZone(
      resource,
      zone,
      tailOf(c, [resource, 'zones', zone]),
      c.req.header('X-Backlit-Zone-Id'),
      { http: toHttpRequest(c, options) },
      parseSearchParams(new URL(c.req.url).search)
    )
    return c.json(response, response.status)
  })

  // One view, addressed by resource, view name and the args tail ([[0094]]).
  routes.get('/:resource/:view/:tail{.*}?', async (c) => {
    const { resource, view } = c.req.param()
    const args = tailOf(c, [resource, view])
    // The page's search state rides the query string on every request
    // ([[0023]]). The adapter parses it once; the kernel puts it on the
    // context, and each binding reads its own namespace.
    const search = parseSearchParams(new URL(c.req.url).search)

    const response = await app.renderView(
      resource,
      view,
      args,
      { http: toHttpRequest(c, options) },
      search
    )

    return c.json(response, response.status)
  })

  return routes
}
