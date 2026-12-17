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
 * Runs the calls of Backlit inside an AdonisJS app. `App.mount` gives it the
 * `App`, and it adds four routes to the router of the app:
 *
 * - `GET <prefix>/manifest` gives the manifest of the app.
 * - `GET <prefix>/views/:resource/:view/*` renders a view.
 * - `GET <prefix>/zones/:resource/:zone/*` renders a zone.
 * - `POST <prefix>/actions/:resource/:action/*` invokes an action with its
 *   body.
 *
 * The rest of the path holds the args, one path segment for each arg. A
 * client encodes each arg with `encodeURIComponent`, so an arg with a `/`
 * arrives whole. A path with no args reaches a view, a zone or an action with
 * no params. The zone gets the header `x-backlit-zone-id` in
 * `ctx.http.headers`, as each call gets each header of its request.
 *
 * AdonisJS owns the request. The middleware of the app, such as its body
 * parser, run before a route of Backlit. `ctx.http` reads the cookies, the IP
 * address and the parsed body from AdonisJS. `ctx.http.body()` gives
 * `request.body()` as it is: nested fields are objects, a repeated field is a
 * list, and a file of a multipart body is a `MultipartFile`.
 */
export class AdonisJsAdapter implements AdapterContract {
  /**
   * The router of the AdonisJS app, which gets the routes of Backlit
   */
  #router: Router

  /**
   * The full config of the adapter, made from its options in the constructor
   */
  #config: Required<AdonisJsOptions>

  /**
   * Turns the options into one full config. `prefix` defaults to `/backlit`,
   * `middleware` to no middleware, and `onError` to the logger of the
   * request. It throws `InvalidArgumentsException` when `prefix` is empty.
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
   * Gives the prefix one `/` at the start and none at the end, so `backlit/`
   * gives `/backlit`. It throws `InvalidArgumentsException` when nothing is
   * left, such as for `''` or `/`.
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
   * Writes an error with the logger of the request. Each call of this
   * adapter has its AdonisJS `HttpContext` in `ctx.http.raw`.
   */
  #logError: HttpErrorReporter = (error, ctx) => {
    adonisContext(ctx)?.logger.error({ err: error }, 'Backlit call failed')
  }

  /**
   * Makes the HTTP kernel of the `App`, and adds the routes of Backlit to the
   * router.
   *
   * @param app - The Backlit app whose manifest, views, zones and actions the
   *   routes give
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
      'attaching the AdonisJS adapter with prefix "%s", %d middleware and the %s onError',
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
   * Adds `GET <prefix>/manifest`. The kernel answers it with no middleware.
   */
  #addManifestRoute(kernel: HttpKernel): void {
    const pattern = `${this.#config.prefix}/manifest`
    debug('adding route GET %s', pattern)
    this.#router.get(pattern, ({ response }) => {
      this.#send(response, kernel.manifest(), 'the manifest')
    })
  }

  /**
   * Adds the two routes of one kind: one with no args, and one with `/*`
   * for the args. AdonisJS needs both, because a wildcard matches only a
   * path with at least one segment after it. The param of the name is the
   * kind, such as `:view`.
   */
  #addCallRoutes(kernel: HttpKernel, method: 'get' | 'post', kind: HttpAddress['kind']): void {
    const pattern = `${this.#config.prefix}/${kind}s/:resource/:${kind}`
    const handler = (ctx: HttpContext) =>
      this.#handle(kernel, ctx, {
        kind,
        resource: String(ctx.params.resource),
        name: String(ctx.params[kind]),
        args: this.#args(ctx),
      })

    const paths = [pattern, `${pattern}/*`]
    paths.forEach((path) => {
      debug('adding route %s %s', method.toUpperCase(), path)
      this.#router[method](path, handler)
    })
  }

  /**
   * The args of the call, from the wildcard of the route. AdonisJS gives one
   * decoded value for each path segment, and no wildcard for the route with
   * no args. A debug line gives the count of the args, never their values.
   */
  #args(ctx: HttpContext): string[] {
    const wildcard: unknown = ctx.params['*']

    /**
     * The route with no args has no wildcard
     */
    if (!Array.isArray(wildcard)) {
      debug('reading no args, as the path has no segment after the name')
      return []
    }

    debug('reading %d args from the path', wildcard.length)
    return wildcard.map(String)
  }

  /**
   * Maps the request of AdonisJS to `ctx.http`, runs the call, and writes the
   * reply to the response of AdonisJS.
   */
  async #handle(kernel: HttpKernel, ctx: HttpContext, address: HttpAddress): Promise<void> {
    const { request, response } = ctx
    const http = new HttpData({
      method: request.method(),
      url: new URL(request.completeUrl(true)),
      headers: this.#headers(ctx),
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
    this.#send(response, reply, `${address.kind} "${address.resource}.${address.name}"`)
  }

  /**
   * Writes a reply of the kernel to the response of AdonisJS. A stream goes
   * out as SSE events in a web `Response`: `response.send` copies its status
   * and its headers, and streams its body.
   */
  #send(response: HttpContext['response'], reply: HttpReply, label: string): void {
    /**
     * A stream writes each event when the kernel gives it
     */
    if (reply.contentType === 'text/event-stream') {
      debug('replying to %s with a stream, status %d', label, reply.status)
      response.send(
        new Response(this.#stream(reply.body), {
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
   * The SSE events as a byte stream. It reads one event each time AdonisJS
   * asks for more. When the client goes away, AdonisJS cancels the stream,
   * and the stream stops the events, so the view or the action stops too.
   */
  #stream(events: AsyncIterable<string>): ReadableStream<Uint8Array> {
    const iterator = events[Symbol.asyncIterator]()
    const encoder = new TextEncoder()
    return new ReadableStream<Uint8Array>({
      async pull(controller) {
        const event = await iterator.next()
        if (event.done === true) {
          controller.close()
        } else {
          controller.enqueue(encoder.encode(event.value))
        }
      },
      async cancel() {
        await iterator.return?.()
      },
    })
  }

  /**
   * The headers of the request, as a standard `Headers`.
   */
  #headers(ctx: HttpContext): Headers {
    const headers = new Headers()
    Object.entries(ctx.request.headers()).forEach(([name, value]) => {
      /**
       * A header that the request repeats keeps each of its values
       */
      if (Array.isArray(value)) {
        value.forEach((item) => headers.append(name, item))
        return
      }

      /**
       * A header with no value is left out
       */
      if (value === undefined) {
        return
      }

      headers.set(name, value)
    })
    return headers
  }
}
