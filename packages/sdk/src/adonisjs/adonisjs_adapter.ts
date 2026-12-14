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
import type { AdapterContract, HttpAddress, HttpErrorReporter } from '@usebacklit/foundation/types'

import debug from '../debug.ts'
import { adonisContext } from './adonis_context.ts'
import type { AdonisJsOptions } from '../types/adonisjs.ts'

/**
 * Runs the calls of Backlit inside an AdonisJS app. `App.mount` gives it the
 * `App`, and it adds two routes to the router of the app:
 *
 * - `GET <prefix>/views/:resource/:view` renders a view.
 * - `POST <prefix>/actions/:resource/:action` invokes an action.
 *
 * The routes give no args, so they reach only a view or an action with no
 * params. The adapter does not add the routes of the manifest and of a zone.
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
   * @param app - The Backlit app whose views and actions the routes run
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
    const prefix = this.#config.prefix
    const viewPattern = `${prefix}/views/:resource/:view`
    const actionPattern = `${prefix}/actions/:resource/:action`

    debug(
      'attaching the AdonisJS adapter with prefix "%s", %d middleware and the %s onError',
      prefix,
      this.#config.middleware.length,
      this.#config.onError === this.#logError ? 'default' : 'app'
    )

    /**
     * The routes give no args yet, so they reach only a view or an action
     * with no params
     */
    debug('adding route GET %s', viewPattern)
    this.#router.get(viewPattern, (ctx) =>
      this.#handle(kernel, ctx, {
        kind: 'view',
        resource: String(ctx.params.resource),
        name: String(ctx.params.view),
        args: [],
      })
    )

    debug('adding route POST %s', actionPattern)
    this.#router.post(actionPattern, (ctx) =>
      this.#handle(kernel, ctx, {
        kind: 'action',
        resource: String(ctx.params.resource),
        name: String(ctx.params.action),
        args: [],
      })
    )
  }

  /**
   * Maps the request of AdonisJS to `ctx.http`, runs the call, and writes the
   * reply to the response of AdonisJS. A stream goes out as SSE events in a
   * web `Response`: `response.send` copies its status and its headers, and
   * streams its body.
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
    if (reply.contentType === 'text/event-stream') {
      debug(
        'replying to %s "%s.%s" with a stream, status %d',
        address.kind,
        address.resource,
        address.name,
        reply.status
      )
      response.send(
        new Response(this.#stream(reply.body), {
          status: reply.status,
          headers: { 'content-type': reply.contentType, 'cache-control': 'no-cache' },
        })
      )
      return
    }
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
