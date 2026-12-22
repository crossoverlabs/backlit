/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { Readable } from 'node:stream'
import type { HttpContext, Router } from '@adonisjs/core/http'
import { type App, HttpKernel } from '@usebacklit/foundation'
import type {
  AdapterContract,
  HandlerAddress,
  HandlerKind,
  HttpData,
  HttpErrorReporter,
  HttpReply,
} from '@usebacklit/foundation/types'

import debug from '../debug.ts'
import { adonisContext } from './adonis_context.ts'
import type { AdonisJsOptions } from '../types/adonisjs.ts'

/**
 * When you call `App.mount`, the adapter registers these Backlit routes
 * with the AdonisJS router.
 *
 * - `GET <prefix>/manifest` returns the manifest.
 * - `GET <prefix>/views/:resource/:view/*` renders a view.
 * - `GET <prefix>/zones/:resource/:zone/*` renders a zone.
 * - `POST <prefix>/actions/:resource/:action/*` invokes an action with its
 *   body.
 *
 * Each path segment after the handler name supplies one argument. Encode
 * each argument with `encodeURIComponent` to keep embedded slashes in the
 * same segment. Handlers without parameters use the path without arguments.
 * Action requests invoked inside a zone pass `x-backlit-zone`, which
 * `HttpKernel` parses onto `ctx.sourceZone`.
 *
 * AdonisJS runs its middleware, including the body parser, before the Backlit
 * route. The adapter reads cookies, IP address and body from AdonisJS.
 * `ctx.http.body()` returns `request.body()` unchanged. Nested fields are
 * objects, repeated fields are arrays and uploaded files are `MultipartFile`
 * instances.
 */
export class AdonisJsAdapter implements AdapterContract {
  /**
   * AdonisJS router where the adapter registers Backlit routes.
   */
  #router: Router

  /**
   * Adapter options with defaults applied.
   */
  #config: Required<AdonisJsOptions>

  /**
   * By default, the adapter mounts routes under `/backlit`, runs no Backlit
   * middleware and logs errors with the request logger.
   *
   * @param router - The router of the AdonisJS app
   * @param options - The options of the adapter
   *
   * @example
   * ```ts
   * const adapter = new AdonisJsAdapter(router, { prefix: '/admin', middleware: [auth] })
   * ```
   */
  constructor(router: Router, options: AdonisJsOptions = {}) {
    this.#router = router
    this.#config = {
      prefix: this.#normalizePrefix(options.prefix ?? '/backlit'),
      middleware: options.middleware ?? [],
      onError: options.onError ?? this.#logError,
    }
  }

  /**
   * Add a leading slash if needed and remove trailing slashes. `''` and `'/'`
   * normalize to `''` so routes mount cleanly at `/manifest`, `/views/...`, etc.
   */
  #normalizePrefix(prefix: string): string {
    const withLeadingSlash = prefix.startsWith('/') ? prefix : `/${prefix}`
    return withLeadingSlash.replace(/\/+$/, '')
  }

  /**
   * Log the error with the request logger from the AdonisJS HTTP context.
   */
  #logError: HttpErrorReporter = (error, ctx) => {
    adonisContext(ctx)?.logger.error({ err: error }, 'Backlit request failed')
  }

  /**
   * Create the HTTP kernel and register the Backlit routes.
   *
   * @param app - Backlit app that handles requests for these routes
   *
   * @example
   * ```ts
   * new App(resolver).mount(new AdonisJsAdapter(router))
   * ```
   */
  attach(app: App): void {
    const kernel = new HttpKernel(app, {
      onError: this.#config.onError,
      middleware: this.#config.middleware,
    })

    debug(
      'mounting AdonisJS routes under "%s" (middleware count: %d, onError: %s)',
      this.#config.prefix || '/',
      this.#config.middleware.length,
      this.#config.onError === this.#logError ? 'default' : 'app'
    )

    this.#addManifestRoute(kernel)
    this.#addHandlerRoutes(kernel, 'get', 'view')
    this.#addHandlerRoutes(kernel, 'get', 'zone')
    this.#addHandlerRoutes(kernel, 'post', 'action')
  }

  /**
   * Register the public manifest route without Backlit middleware.
   */
  #addManifestRoute(kernel: HttpKernel): void {
    const pattern = `${this.#config.prefix}/manifest`
    debug('adding route GET %s', pattern)
    this.#router.get(pattern, ({ response }) => {
      this.#sendReply(response, kernel.manifest(), 'the manifest')
    })
  }

  /**
   * Register both the base path and a wildcard route. AdonisJS only matches
   * the wildcard when at least one argument follows the handler name.
   */
  #addHandlerRoutes(kernel: HttpKernel, method: 'get' | 'post', kind: HandlerKind): void {
    const pattern = `${this.#config.prefix}/${kind}s/:resource/:${kind}`
    const handler = (ctx: HttpContext) =>
      this.#handleRequest(kernel, ctx, {
        kind,
        resource: String(ctx.params.resource),
        name: String(ctx.params[kind]),
        args: this.#readPathArgs(ctx),
      })

    const paths = [pattern, `${pattern}/*`]
    paths.forEach((path) => {
      debug('adding route %s %s', method.toUpperCase(), path)
      this.#router[method](path, handler)
    })
  }

  /**
   * Read the decoded path segments after the handler name. Log only the
   * argument count to avoid exposing argument values.
   */
  #readPathArgs(ctx: HttpContext): string[] {
    const wildcard: unknown = ctx.params['*']

    /**
     * A request without arguments has no wildcard parameter.
     */
    if (!Array.isArray(wildcard)) {
      debug('no path arguments')
      return []
    }

    debug('path argument count: %d', wildcard.length)
    return wildcard.map(String)
  }

  /**
   * Pass the AdonisJS request to the kernel and send its reply.
   */
  async #handleRequest(
    kernel: HttpKernel,
    ctx: HttpContext,
    address: HandlerAddress
  ): Promise<void> {
    const { request, response } = ctx
    const http: HttpData = {
      method: request.method(),
      url: new URL(request.completeUrl(true)),
      headers: this.#copyRequestHeaders(ctx),
      ip: request.ip(),
      cookies: {
        get: (name) => {
          const value: unknown = request.cookie(name)
          return typeof value === 'string' ? value : null
        },
        set: (name, value, options) => {
          response.cookie(name, value, options)
        },
        delete: (name, options) => {
          response.clearCookie(name, options)
        },
      },
      body: async () => request.body(),
      raw: ctx,
    }

    const reply = await kernel.handle(http, address)
    this.#sendReply(response, reply, `${address.kind} "${address.resource}.${address.name}"`)
  }

  /**
   * Write the reply status, headers and body. For server-sent events, stream
   * directly through AdonisJS so client disconnects destroy the readable and
   * close the underlying async iterator.
   */
  #sendReply(response: HttpContext['response'], reply: HttpReply, label: string): void {
    response.status(reply.status)
    response.header('content-type', reply.contentType)

    if (reply.contentType === 'text/event-stream') {
      debug('replying to %s with a stream, status %d', label, reply.status)
      response.header('cache-control', 'no-cache')
      response.stream(Readable.from(reply.body, { objectMode: false }))
      return
    }

    debug('replying to %s with status %d', label, reply.status)
    response.send(reply.body)
  }

  /**
   * Copy the AdonisJS request headers into a standard `Headers` instance.
   */
  #copyRequestHeaders(ctx: HttpContext): Headers {
    const headers = new Headers()
    for (const [name, value] of Object.entries(ctx.request.headers())) {
      if (Array.isArray(value)) {
        for (const item of value) {
          headers.append(name, item)
        }
      } else if (value !== undefined) {
        headers.set(name, value)
      }
    }
    return headers
  }
}
