/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { HttpContext, Router } from '@adonisjs/core/http'
import { InvalidArgumentsException } from '@poppinss/exception'
import { type App, HttpData, HttpKernel } from '@usebacklit/foundation'
import type {
  AdapterContract,
  HttpAddress,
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
 * Zones read `x-backlit-zone-id` from `ctx.http.headers` like any other header.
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
   * middleware and logs errors with the request logger. An empty route prefix
   * throws `InvalidArgumentsException`.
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
   * Add a leading slash if needed and remove trailing slashes. Reject an
   * empty result to keep Backlit routes off the root path.
   */
  #normalizePrefix(prefix: string): string {
    const withLeadingSlash = prefix.startsWith('/') ? prefix : `/${prefix}`
    const normalized = withLeadingSlash.replace(/\/+$/, '')

    /**
     * An empty prefix would put the routes of Backlit at the root of the app
     */
    if (normalized === '') {
      throw new InvalidArgumentsException(
        'Invalid AdonisJS adapter options. "prefix" must not be empty'
      )
    }

    return normalized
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
      this.#config.prefix,
      this.#config.middleware.length,
      this.#config.onError === this.#logError ? 'default' : 'app'
    )

    this.#addManifestRoute(kernel)
    this.#addCallRoutes(kernel, 'get', 'view')
    this.#addCallRoutes(kernel, 'get', 'zone')
    this.#addCallRoutes(kernel, 'post', 'action')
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
  #addCallRoutes(kernel: HttpKernel, method: 'get' | 'post', kind: HttpAddress['kind']): void {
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
  async #handleRequest(kernel: HttpKernel, ctx: HttpContext, address: HttpAddress): Promise<void> {
    const { request, response } = ctx
    const http = new HttpData({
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
      bodyparser: {
        body: async () => request.body(),
      },
      raw: ctx,
    })

    const reply = await kernel.handle(http, address)
    this.#sendReply(response, reply, `${address.kind} "${address.resource}.${address.name}"`)
  }

  /**
   * Use a web `Response` for server-sent events so AdonisJS copies the status
   * and headers and streams the body.
   */
  #sendReply(response: HttpContext['response'], reply: HttpReply, label: string): void {
    /**
     * Send events as they arrive and prevent caching.
     */
    if (reply.contentType === 'text/event-stream') {
      debug('replying to %s with a stream, status %d', label, reply.status)
      response.send(
        new Response(this.#createEventStream(reply.body), {
          status: reply.status,
          headers: { 'content-type': reply.contentType, 'cache-control': 'no-cache' },
        })
      )
      return
    }

    debug('replying to %s with status %d', label, reply.status)
    response.status(reply.status)
    response.header('content-type', reply.contentType)
    response.send(reply.body)
  }

  /**
   * Encode one event per read. When the client disconnects, AdonisJS cancels
   * the stream and we close the source iterator.
   */
  #createEventStream(events: AsyncIterable<string>): ReadableStream<Uint8Array> {
    const iterator = events[Symbol.asyncIterator]()
    const encoder = new TextEncoder()
    return new ReadableStream<Uint8Array>({
      /** Encode the next event or close the stream when the iterator ends. */
      async pull(controller) {
        const event = await iterator.next()
        if (event.done === true) {
          controller.close()
        } else {
          controller.enqueue(encoder.encode(event.value))
        }
      },
      /** Ask the source iterator to stop when the reader cancels the stream. */
      async cancel() {
        await iterator.return?.()
      },
    })
  }

  /**
   * Copy the AdonisJS request headers into a standard `Headers` instance.
   */
  #copyRequestHeaders(ctx: HttpContext): Headers {
    const headers = new Headers()
    Object.entries(ctx.request.headers()).forEach(([name, value]) => {
      /**
       * Append every value of a repeated header.
       */
      if (Array.isArray(value)) {
        value.forEach((item) => headers.append(name, item))
        return
      }

      /**
       * Skip headers without a value.
       */
      if (value === undefined) {
        return
      }

      headers.set(name, value)
    })
    return headers
  }
}
