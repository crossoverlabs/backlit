/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BacklitResponse, ErrorResponse } from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }
import type { App } from '../app.ts'
import { Context } from '../context.ts'
import type { HttpData } from './http_data.ts'
import { isStream } from '../is_stream.ts'
import { MiddlewareRunner } from '../middleware_runner.ts'
import type { HttpAddress, HttpErrorReporter, HttpKernelOptions, HttpReply } from '../types.ts'

/**
 * The code that each HTTP adapter shares. An adapter maps its framework to
 * `HttpData`, calls `handle` with the address of its route, and writes the
 * reply that `handle` gives.
 *
 * `handle` runs in this order. `App.resolve` finds the address, and an
 * unknown address gives an `error` response with status `404`. For an
 * action, it reads the body, and a body that is not valid gives an `error`
 * response with status `400`. Then it runs the middleware chain, which ends
 * in `renderView` or in `invokeAction`.
 *
 * An error from the chain, a view or an action gives an `error` response with
 * status `500`, and goes to `onError` with the context. In a stream, the
 * `error` response is the last event.
 *
 * ```ts
 * const kernel = new HttpKernel(app, { middleware: [auth], onError: report })
 * const reply = await kernel.handle(http, { kind: 'view', resource: 'invoices', name: 'index' })
 * ```
 */
export class HttpKernel {
  #app: App
  #runner: MiddlewareRunner
  #onError: HttpErrorReporter

  constructor(app: App, options: HttpKernelOptions) {
    this.#app = app
    this.#onError = options.onError
    this.#runner = new MiddlewareRunner(options.middleware ?? [], async (error, ctx) => {
      await this.#onError(error, ctx)
      return this.#error(500, 'Server error')
    })
  }

  /**
   * An `error` response with the release version of the packages.
   */
  #error(status: number, message: string): ErrorResponse {
    return { backlit: packageJson.version, type: 'error', status, message }
  }

  /**
   * Reads the input of an action by the content type of the request. JSON
   * gives the parsed value. Form data gives the `FormData`. Any other content
   * type, or no body, gives `undefined`.
   */
  async #readInput(http: HttpData): Promise<unknown> {
    const contentType = http.headers.get('content-type')?.toLowerCase() ?? ''
    if (contentType.includes('json')) {
      return http.json()
    }
    if (
      contentType.includes('multipart/form-data') ||
      contentType.includes('application/x-www-form-urlencoded')
    ) {
      return http.formdata()
    }
    return undefined
  }

  /**
   * One SSE event for each Backlit response of a stream. When the stream
   * throws, the error goes to `onError`, and the last event is an `error`
   * response with status `500`.
   */
  async *#events(stream: AsyncIterable<BacklitResponse>, ctx: Context): AsyncIterable<string> {
    try {
      for await (const response of stream) {
        yield `data: ${JSON.stringify(response)}\n\n`
      }
      // oxlint-disable-next-line backlit/catch-rethrows -- the decision on an error in an HTTP call turns each error of a stream into the last `error` event. The headers are sent, so no other code can answer.
    } catch (error) {
      await this.#onError(error, ctx)
      yield `data: ${JSON.stringify(this.#error(500, 'Server error'))}\n\n`
    }
  }

  /**
   * Runs one HTTP call, and gives what the adapter writes. It locks the
   * cookies before it returns.
   */
  async handle(http: HttpData, address: HttpAddress): Promise<HttpReply> {
    try {
      const resolution =
        address.kind === 'view'
          ? await this.#app.resolve('view', { resource: address.resource, view: address.name })
          : await this.#app.resolve('action', { resource: address.resource, action: address.name })
      if (!resolution.exists) {
        const response = this.#error(
          404,
          `Unknown ${address.kind} "${address.resource}.${address.name}"`
        )
        return {
          status: 404,
          contentType: 'application/vnd.backlit+json',
          body: JSON.stringify(response),
        }
      }

      const ctx = new Context({
        protocol: 'backlit',
        kind: address.kind,
        resource: address.resource,
        name: address.name,
        isPublic: resolution.isPublic,
        http,
      })

      let input: unknown
      if (address.kind === 'action') {
        try {
          input = await this.#readInput(http)
        } catch (error) {
          /**
           * The bodyparser adapter rejects as the Fetch API does: with a
           * `SyntaxError` for JSON that is not valid, and with a `TypeError`
           * for form data that is not valid.
           */
          if (error instanceof SyntaxError || error instanceof TypeError) {
            const response = this.#error(400, 'Bad request')
            return {
              status: 400,
              contentType: 'application/vnd.backlit+json',
              body: JSON.stringify(response),
            }
          }
          throw error
        }
      }

      const result = await this.#runner.run(ctx, () =>
        address.kind === 'view'
          ? this.#app.renderView(ctx, { resource: address.resource, view: address.name })
          : this.#app.invokeAction(ctx, { resource: address.resource, action: address.name }, input)
      )
      if (isStream(result)) {
        return { status: 200, contentType: 'text/event-stream', body: this.#events(result, ctx) }
      }
      return {
        status: result.status,
        contentType: 'application/vnd.backlit+json',
        body: JSON.stringify(result),
      }
    } finally {
      http.cookies.lock()
    }
  }
}
