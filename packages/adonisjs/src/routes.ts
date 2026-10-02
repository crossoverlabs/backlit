/*
 * @backlit/adonisjs
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { readFile } from 'node:fs/promises'
import type { HttpContext, Router } from '@adonisjs/core/http'
import type { App } from '@backlit/sdk'
import type { ErrorResponse } from '@backlit/contract'
import type { CookieJar } from '@backlit/sdk/types'
import { HttpRequest, parseSearchParams } from '@backlit/sdk'

/**
 * Reads the address tail from the raw path ([[0094]]): the segments after the
 * named prefix, each URL-decoded. The adapter never interprets them — the
 * kernel zips them against the declaration it finds.
 *
 * The tail must come from the raw path, not from the wildcard param: the
 * router decodes a param before a handler sees it, and a decoded tail is
 * ambiguous — an arg that contains an encoded slash reads as two segments.
 * `request.url()` keeps each segment's encoding, so the split runs first and
 * the decode runs for each segment on its own.
 */
function tailOf(ctx: HttpContext, prefix: string[]): string[] {
  const marker = `/${prefix.join('/')}/`
  const path = ctx.request.url()
  const start = path.indexOf(marker)

  if (start === -1) {
    return []
  }

  return path
    .slice(start + marker.length)
    .split('/')
    .filter((segment) => segment !== '')
    .map(decodeURIComponent)
}

/**
 * The request headers as single values. Node gives a repeated header as an
 * array, and the transport request declares one string for each name.
 */
function headersOf(ctx: HttpContext): Record<string, string> {
  const headers: Record<string, string> = {}

  for (const [name, value] of Object.entries(ctx.request.headers())) {
    if (value !== undefined) {
      headers[name] = Array.isArray(value) ? value.join(', ') : value
    }
  }

  return headers
}

/**
 * The body as form data. The body parser writes each uploaded file to a
 * temporary path, so a file is read from disk here and only when a middleware
 * asks for the form data.
 */
async function formdataOf(ctx: HttpContext): Promise<FormData> {
  const formdata = new FormData()

  for (const [name, value] of Object.entries(ctx.request.body())) {
    for (const item of Array.isArray(value) ? value : [value]) {
      formdata.append(name, String(item))
    }
  }

  for (const [name, value] of Object.entries(ctx.request.allFiles())) {
    for (const file of Array.isArray(value) ? value : [value]) {
      if (file.tmpPath) {
        const contents = await readFile(file.tmpPath)
        formdata.append(
          name,
          new File([contents], file.clientName, { type: `${file.type}/${file.subtype}` })
        )
      }
    }
  }

  return formdata
}

/**
 * Builds the cookie jar from the AdonisJS cookie methods ([[0203]]). AdonisJS
 * signs each cookie with the app key and verifies it on read, so a cookie
 * with a signature that is not valid reads as `undefined`.
 *
 * AdonisJS adds each write to the response that the route sends.
 */
function toCookieJar(ctx: HttpContext): CookieJar {
  return {
    async get(name) {
      return ctx.request.cookie(name)
    },
    async set(name, value, options) {
      ctx.response.cookie(name, value, options)
    },
    delete(name, options) {
      ctx.response.clearCookie(name, options)
    },
  }
}

/**
 * Builds the transport request from what the framework already parsed
 * ([[0101]]). Every accessor is lazy: nothing is read until a middleware asks.
 */
function toHttpRequest(ctx: HttpContext): HttpRequest {
  return new HttpRequest({
    query: () => ctx.request.qs() as Record<string, string | string[]>,
    headers: () => headersOf(ctx),
    json: async () => ctx.request.body(),
    formdata: () => formdataOf(ctx),
    cookies: toCookieJar(ctx),
  })
}

/**
 * The route mounts for one Backlit app ([[0101]], [[0109]]): the manifest,
 * actions, lookups, zones, and views. Each route parses the
 * address parts, builds the transport request, makes one app call, and
 * serializes the response with its status. The address checks and the
 * not-found responses live in the kernel.
 *
 * Each request category registers two patterns: one without an address tail
 * and one with it. A wildcard matches one segment at least, and a view
 * without args has none.
 *
 * The host mounts the result where its URL scheme wants it ([[0023]],
 * [[0044]]):
 *
 * ```ts
 * router.group(() => backlitRoutes(router, app)).prefix('/api')
 * ```
 */
export function backlitRoutes(router: Router, app: App<any>): void {
  // The app returns the manifest without loading a resource. It is not a
  // protocol response, so it is the one bare payload.
  router.get('/manifest', (ctx) => ctx.response.json(app.toManifest()))

  // The action has its own URL segment. This prevents an action name from
  // being read as a view name. The final URL segments contain the ordered
  // args.
  //
  // The body parser reads the body before the router runs, and a body it
  // cannot read never reaches this handler. An absent body does, and an
  // action always carries a payload, so it is the adapter's `E_INVALID_BODY`
  // with status 400 ([[0107]]). Everything after that is one app call.
  //
  // The raw body is the test for an absent one. It is null only when no body
  // arrived: an empty object is a payload an action can accept, and it gives
  // the string `{}`. A `content-length` of zero is still a header, so
  // `hasBody` answers true for a request that carries nothing.
  const action = async (ctx: HttpContext) => {
    if (ctx.request.raw() === null) {
      const response: ErrorResponse = { kind: 'error', status: 400, code: 'E_INVALID_BODY' }
      return ctx.response.status(response.status).json(response)
    }

    const resource = ctx.request.param('resource') as string
    const name = ctx.request.param('action') as string
    const response = await app.handleAction(
      resource,
      name,
      ctx.request.body(),
      tailOf(ctx, [resource, 'actions', name]),
      { http: toHttpRequest(ctx) }
    )
    return ctx.response.status(response.status).json(response)
  }

  router.post('/:resource/actions/:action', action)
  router.post('/:resource/actions/:action/*', action)

  // One lookup, requested with a search query and the args for its params
  // ([[0099]], [[0154]]). It sits under a segment of its own for the reason
  // an action does: its name can never be read as a view's. The router puts
  // a static segment before a param, so `/customers/lookups/picker` never
  // reads as a view named "lookups".
  //
  // The args are the address tail, the same as a view's. The search query is
  // in the query string. An absent one is the empty ask — a picker opened
  // before typing, or a closed list — and the resolver returns a response
  // for it too.
  const lookup = async (ctx: HttpContext) => {
    const resource = ctx.request.param('resource') as string
    const name = ctx.request.param('lookup') as string
    const searchQuery = ctx.request.qs().searchQuery
    const response = await app.handleLookup(
      resource,
      name,
      typeof searchQuery === 'string' ? searchQuery : '',
      tailOf(ctx, [resource, 'lookups', name]),
      { http: toHttpRequest(ctx) }
    )
    return ctx.response.status(response.status).json(response)
  }

  router.get('/:resource/lookups/:lookup', lookup)
  router.get('/:resource/lookups/:lookup/*', lookup)

  // One zone, addressed by resource, zone name and the args tail ([[0208]]).
  // It sits under a segment of its own for the reason a lookup does: its
  // name can never be read as a view's. The zone ID is not part of the
  // address, so it travels in `X-Backlit-Zone-Id`. The page's search state
  // is in the query string, and the zone reads its own namespace from it.
  const zone = async (ctx: HttpContext) => {
    const resource = ctx.request.param('resource') as string
    const name = ctx.request.param('zone') as string
    const response = await app.renderZone(
      resource,
      name,
      tailOf(ctx, [resource, 'zones', name]),
      ctx.request.header('X-Backlit-Zone-Id'),
      { http: toHttpRequest(ctx) },
      parseSearchParams(ctx.request.parsedUrl.query)
    )
    return ctx.response.status(response.status).json(response)
  }

  router.get('/:resource/zones/:zone', zone)
  router.get('/:resource/zones/:zone/*', zone)

  // One view, addressed by resource, view name and the args tail ([[0094]]).
  const view = async (ctx: HttpContext) => {
    const resource = ctx.request.param('resource') as string
    const name = ctx.request.param('view') as string
    const args = tailOf(ctx, [resource, name])
    // The page's search state rides the query string on every request
    // ([[0023]]). The adapter parses it once; the kernel puts it on the
    // context, and each binding reads its own namespace.
    const search = parseSearchParams(ctx.request.parsedUrl.query)

    const response = await app.renderView(
      resource,
      name,
      args,
      { http: toHttpRequest(ctx) },
      search
    )

    return ctx.response.status(response.status).json(response)
  }

  router.get('/:resource/:view', view)
  router.get('/:resource/:view/*', view)
}
