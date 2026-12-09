/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { HttpContext, Router } from '@adonisjs/core/http'
import { type App, HttpData, HttpKernel } from '@usebacklit/foundation'
import type { Adapter, HttpAddress, HttpErrorReporter } from '@usebacklit/foundation/types'

import { adonisContext } from './adonis_context.ts'
import type { AdonisJsOptions } from '../types/adonisjs.ts'

/**
 * Runs the calls of Backlit inside an AdonisJS app. `App.mount` gives it the
 * `App`, and it adds two routes to the router of the app:
 *
 * - `GET <prefix>/views/:resource/:view` renders a view.
 * - `POST <prefix>/actions/:resource/:action` invokes an action.
 *
 * AdonisJS owns the request. The middleware of the app, such as its body
 * parser, run before a route of Backlit. `ctx.http` reads the cookies, the IP
 * address and the parsed body from AdonisJS.
 */
export class AdonisJsAdapter implements Adapter {
  #router: Router
  #options: AdonisJsOptions

  constructor(router: Router, options: AdonisJsOptions = {}) {
    this.#router = router
    this.#options = options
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
   */
  attach(app: App): void {
    const kernel = new HttpKernel(app, {
      onError: this.#options.onError ?? this.#logError,
      ...(this.#options.middleware !== undefined && { middleware: this.#options.middleware }),
    })
    const prefix = this.#options.prefix ?? '/backlit'

    this.#router.get(`${prefix}/views/:resource/:view`, (ctx) =>
      this.#handle(kernel, ctx, {
        kind: 'view',
        resource: String(ctx.params.resource),
        name: String(ctx.params.view),
      })
    )
    this.#router.post(`${prefix}/actions/:resource/:action`, (ctx) =>
      this.#handle(kernel, ctx, {
        kind: 'action',
        resource: String(ctx.params.resource),
        name: String(ctx.params.action),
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
          return typeof value === 'string' ? value : undefined
        },
        set: (name, value, options) => {
          response.cookie(name, value, options)
        },
        delete: (name, options) => {
          response.clearCookie(name, options)
        },
      },
      bodyparser: {
        json: async () => request.body(),
        formdata: async () => this.#formData(request.body()),
      },
      raw: ctx,
    })

    const reply = await kernel.handle(http, address)
    if (reply.contentType === 'text/event-stream') {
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

  /**
   * The fields that the body parser of the app read, as `FormData`. The body
   * parser turns `user[name]` into an object and a repeated name into a
   * list, so each nested value goes back to the name that the form sent:
   * `user[name]` for a key of an object, `lines[0][sku]` for a key of an
   * object in a list, and the same name again for each other item of a list. The body parser turns an empty field into `null`, and it
   * goes back to an empty string.
   *
   * The files of a multipart body are not fields, and they are not here.
   */
  #formData(body: Record<string, unknown>): FormData {
    const form = new FormData()
    for (const [name, value] of Object.entries(body)) {
      this.#appendField(form, name, value)
    }
    return form
  }

  /**
   * Appends one value of the body under its name, and each nested value under
   * its nested name.
   */
  #appendField(form: FormData, name: string, value: unknown): void {
    if (value === null || value === undefined) {
      form.append(name, '')
    } else if (Array.isArray(value)) {
      for (const [index, item] of value.entries()) {
        const itemName = item !== null && typeof item === 'object' ? `${name}[${index}]` : name
        this.#appendField(form, itemName, item)
      }
    } else if (typeof value === 'object') {
      for (const [key, nested] of Object.entries(value)) {
        this.#appendField(form, `${name}[${key}]`, nested)
      }
    } else {
      form.append(name, String(value))
    }
  }
}
