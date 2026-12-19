/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'
import type { BacklitResponse, ErrorResponse } from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }
import type { App } from '../app.ts'
import { Context } from '../context.ts'
import debug from '../debug.ts'
import type { HttpData } from './http_data.ts'
import { isStream } from '../is_stream.ts'
import { MiddlewareRunner } from '../middleware_runner.ts'
import { httpHandle } from '../tracing_channels.ts'
import type {
  HandlerResult,
  HttpAddress,
  HttpErrorReporter,
  HttpHandleTracingData,
  HttpKernelOptions,
  HttpReply,
  Resolution,
} from '../types.ts'

/**
 * HTTP adapters convert framework requests to `HttpData`, call `handle` and
 * write the reply. Each adapter documents which routes it registers.
 *
 * - `GET <prefix>/manifest` returns the manifest through `manifest()`.
 * - `GET <prefix>/views/:resource/:view/*` renders a view.
 * - `GET <prefix>/zones/:resource/:zone/*` renders a zone.
 * - `POST <prefix>/actions/:resource/:action/*` invokes an action.
 *
 * The default prefix is `/backlit`. Some adapters, including AdonisJS, let
 * you change it. Pass `handle` an `HttpAddress` with the route kind, resource
 * and handler name. Each remaining path segment becomes one argument.
 *
 * The kernel resolves the address first. An unknown address or incorrect
 * argument count returns 404. For actions, the kernel reads `ctx.http.body()`
 * before running middleware. Invalid JSON or form data returns 400 without
 * calling `onError`. The middleware chain ends in `renderView`, `renderZone`
 * or `invokeAction`.
 *
 * The kernel reports unexpected errors to `onError` and returns 500. If the
 * resolver fails, the kernel builds a private context from the route. If a
 * stream fails, the last event carries the error. The adapter must ensure
 * `onError` never throws because the kernel lets that exception propagate.
 *
 * Subscribers to `backlit.foundation.http.handle` receive one span for each
 * view, zone or action request. Manifest requests skip tracing.
 * The span ends when the reply is ready or the stream finishes, fails or is
 * cancelled. Each call to `onError` produces an error event. Responses with
 * status 400, 401 or 404 set only the status.
 *
 * @example
 * ```ts
 * const kernel = new HttpKernel(app, { middleware: [auth], onError: report })
 * const reply = await kernel.handle(http, {
 *   kind: 'view',
 *   resource: 'invoices',
 *   name: 'show',
 *   args: ['7'],
 * })
 * ```
 */
export class HttpKernel {
  /**
   * Resolves and runs views, zones and actions
   */
  #app: App

  /**
   * Runs the middleware registered by the adapter
   */
  #runner: MiddlewareRunner

  /**
   * Receives the error and the request’s `Context`.
   */
  #onError: HttpErrorReporter

  /**
   * Key each trace by its request so later steps can retrieve it through
   * `ctx.http`.
   */
  #tracingData = new WeakMap<HttpData, HttpHandleTracingData>()

  /**
   * @param app - Resolves and runs views, zones and actions
   * @param options - Middleware and error reporter supplied by the adapter
   *
   * @example
   * ```ts
   * const kernel = new HttpKernel(app, { middleware: [auth], onError: report })
   * ```
   */
  constructor(app: App, options: HttpKernelOptions) {
    this.#assertOptions(options)
    this.#app = app
    this.#onError = options.onError
    this.#runner = new MiddlewareRunner(options.middleware ?? [], async (error, ctx) => {
      await this.#reportError('the middleware chain', error, ctx)
      return this.#createErrorResponse(500, 'Server error')
    })
  }

  /**
   * Validate adapter options at runtime. Invalid options throw
   * `InvalidArgumentsException`.
   */
  #assertOptions(options: HttpKernelOptions): void {
    /**
     * Reject null, arrays and primitive values.
     */
    const isOptionsObject =
      typeof options === 'object' && options !== null && !Array.isArray(options)
    if (!isOptionsObject) {
      throw new InvalidArgumentsException(
        'Invalid HttpKernel options. The options must be an object'
      )
    }

    /**
     * `onError` is required, and the kernel calls it
     */
    if (typeof options.onError !== 'function') {
      throw new InvalidArgumentsException(
        'Invalid HttpKernel options. The "onError" option must be a function'
      )
    }

    /**
     * The middleware list is optional.
     */
    if (options.middleware === undefined) {
      return
    }

    /**
     * The kernel runs the middleware in the order of the list
     */
    if (!Array.isArray(options.middleware)) {
      throw new InvalidArgumentsException(
        'Invalid HttpKernel options. The "middleware" option must be an array of functions'
      )
    }

    /**
     * Check that every middleware entry is callable.
     */
    const hasNonFunction = options.middleware.some((middleware) => typeof middleware !== 'function')
    if (hasNonFunction) {
      throw new InvalidArgumentsException(
        'Invalid HttpKernel options. Each item of the "middleware" option must be a function'
      )
    }
  }

  /**
   * Return the public manifest with status 200, or 404 if none is configured.
   * This route bypasses middleware, handlers and tracing.
   *
   * @example
   * ```ts
   * const reply = kernel.manifest()
   * ```
   */
  manifest(): HttpReply {
    const manifest = this.#app.getManifest()

    /**
     * The app has no manifest
     */
    if (manifest === null) {
      debug('no manifest configured (404)')
      return this.#createJsonReply(this.#createErrorResponse(404, 'No manifest'))
    }

    debug('serving manifest (200)')
    return {
      status: 200,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify(manifest),
    }
  }

  /**
   * Handle a request and return the reply for the adapter to write. Trace
   * the request only when the channel has subscribers.
   *
   * @param http - Request data from the adapter
   * @param address - Handler address parsed from the route
   *
   * @example
   * ```ts
   * const reply = await kernel.handle(http, {
   *   kind: 'view',
   *   resource: 'invoices',
   *   name: 'show',
   *   args: ['7'],
   * })
   * ```
   */
  async handle(http: HttpData, address: HttpAddress): Promise<HttpReply> {
    return this.#traceHttpRequest(http, address, async (tracingData) => {
      const addressResult = await this.#resolveAddressOrReply(http, address, tracingData)

      /**
       * Stop before reading the body if address resolution failed.
       */
      if ('reply' in addressResult) {
        return addressResult.reply
      }

      const ctx = this.#createContext(http, address, addressResult.resolution.isPublic)
      const inputResult = await this.#readInput(http, ctx, address, tracingData)

      /**
       * Skip middleware if the body parser failed.
       */
      if ('reply' in inputResult) {
        return inputResult.reply
      }

      const result = await this.#runMiddleware(ctx, address, inputResult.input)
      return this.#toReply(result, ctx, tracingData)
    })
  }

  /**
   * Trace the request only when the channel has subscribers.
   *
   * Follow the event order of `tracePromise`. Publish `start` through
   * `runStores` so view spans nest under the request span, then publish
   * `end`. Publish `error` for each error passed to `onError`. Publish
   * `asyncStart` and `asyncEnd` when the reply is ready. For streams,
   * `#encodeEvents` closes the span when the stream ends.
   */
  async #traceHttpRequest(
    http: HttpData,
    address: HttpAddress,
    handleRequest: (tracingData: HttpHandleTracingData | undefined) => Promise<HttpReply>
  ): Promise<HttpReply> {
    /**
     * Skip tracing when no one is listening.
     */
    if (!httpHandle.hasSubscribers) {
      return handleRequest(undefined)
    }

    const tracingData: HttpHandleTracingData = {
      kind: address.kind,
      resource: address.resource,
      name: address.name,
    }
    this.#tracingData.set(http, tracingData)

    let reply: HttpReply
    try {
      reply = await httpHandle.start.runStores(tracingData, () => {
        try {
          return handleRequest(tracingData)
        } finally {
          httpHandle.end.publish(tracingData)
        }
      })
    } catch (error) {
      /**
       * If `onError` throws, close the span with that error before
       * propagating it to the adapter.
       */
      tracingData.error = error
      httpHandle.error.publish(tracingData)
      httpHandle.asyncStart.publish(tracingData)
      httpHandle.asyncEnd.publish(tracingData)
      throw error
    } finally {
      this.#tracingData.delete(http)
    }

    /**
     * Keep the span open until the adapter finishes reading the stream.
     */
    if (reply.contentType === 'text/event-stream') {
      return reply
    }

    tracingData.status = reply.status
    httpHandle.asyncStart.publish(tracingData)
    httpHandle.asyncEnd.publish(tracingData)
    return reply
  }

  /**
   * Resolve the address or return an HTTP reply immediately. Unknown
   * addresses produce a 404. If the resolver throws, return a 500.
   */
  async #resolveAddressOrReply(
    http: HttpData,
    address: HttpAddress,
    tracingData: HttpHandleTracingData | undefined
  ): Promise<{ resolution: Resolution } | { reply: HttpReply }> {
    let resolution: Resolution
    try {
      resolution = await this.#resolveAddress(address)
      /* oxlint-disable-next-line backlit/catch-rethrows -- Decision 0061 maps resolver errors to a 500 response. */
    } catch (error) {
      /**
       * Use a private context when resolution fails because the handler’s
       * visibility is unknown.
       */
      debug(
        'resolver failed for %s "%s.%s", using a private context',
        address.kind,
        address.resource,
        address.name
      )
      const reply = await this.#serverError(
        'the resolver',
        error,
        this.#createContext(http, address, false),
        tracingData
      )
      return { reply }
    }

    /**
     * The resolver does not know the address
     */
    if (!resolution.isFound) {
      debug('unknown %s "%s.%s" (404)', address.kind, address.resource, address.name)
      const response = this.#createErrorResponse(
        404,
        `Unknown ${address.kind} "${address.resource}.${address.name}"`
      )
      return { reply: this.#createJsonReply(response) }
    }

    return { resolution }
  }

  /**
   * Look up the route using the address type for its handler.
   */
  async #resolveAddress(address: HttpAddress): Promise<Resolution> {
    const { kind, resource, name, args } = address
    if (kind === 'view') {
      return this.#app.resolve('view', { resource, view: name, args })
    }
    if (kind === 'zone') {
      return this.#app.resolve('zone', { resource, zone: name, args })
    }
    return this.#app.resolve('action', { resource, action: name, args })
  }

  /**
   * Only actions read a request body. Return 400 for malformed JSON or form
   * data and 500 for unexpected parser errors.
   */
  async #readInput(
    http: HttpData,
    ctx: Context,
    address: HttpAddress,
    tracingData: HttpHandleTracingData | undefined
  ): Promise<{ input: unknown } | { reply: HttpReply }> {
    /**
     * Skip the body for views and zones. Like `#resolveAddress` and
     * `#dispatchRequest`, treat every other kind as an action.
     */
    const isViewOrZone = address.kind === 'view' || address.kind === 'zone'
    if (isViewOrZone) {
      return { input: undefined }
    }

    try {
      return { input: await http.body() }
      /* oxlint-disable-next-line backlit/catch-rethrows -- Decision 0061 maps unexpected body parser errors to a 500 response. */
    } catch (error) {
      /**
       * The adapter follows Fetch conventions. Invalid JSON raises a
       * `SyntaxError`, and invalid form data raises a `TypeError`.
       */
      const isBodyNotValid = error instanceof SyntaxError || error instanceof TypeError
      if (isBodyNotValid) {
        /**
         * Log only the error class. A JSON parser’s message can expose part
         * of the request body.
         */
        debug(
          'invalid request body for %s "%s.%s" (400): %s',
          address.kind,
          address.resource,
          address.name,
          error.constructor.name
        )
        return { reply: this.#createJsonReply(this.#createErrorResponse(400, 'Bad request')) }
      }

      return { reply: await this.#serverError('the body', error, ctx, tracingData) }
    }
  }

  /**
   * Runs the middleware chain, which ends in `renderView`, `renderZone` or
   * `invokeAction`, and gives its result.
   */
  async #runMiddleware(ctx: Context, address: HttpAddress, input: unknown): Promise<HandlerResult> {
    return this.#runner.run(ctx, () => this.#dispatchRequest(ctx, address, input))
  }

  /**
   * Dispatch to the app method for this handler kind.
   */
  async #dispatchRequest(
    ctx: Context,
    address: HttpAddress,
    input: unknown
  ): Promise<HandlerResult> {
    const { kind, resource, name, args } = address
    if (kind === 'view') {
      return this.#app.renderView(ctx, { resource, view: name, args })
    }
    if (kind === 'zone') {
      return this.#app.renderZone(ctx, { resource, zone: name, args })
    }
    return this.#app.invokeAction(ctx, { resource, action: name, args }, input)
  }

  /**
   * Serialize a single response as JSON or send a stream as server-sent
   * events with status 200.
   */
  async #toReply(
    result: HandlerResult,
    ctx: Context,
    tracingData: HttpHandleTracingData | undefined
  ): Promise<HttpReply> {
    try {
      /**
       * Send each response as a separate event.
       */
      if (isStream(result)) {
        debug('streaming %s "%s.%s" (200)', ctx.kind, ctx.resource, ctx.name)
        return {
          status: 200,
          contentType: 'text/event-stream',
          body: this.#encodeEvents(result, ctx, tracingData),
        }
      }

      return this.#createJsonReply(result)
      /* oxlint-disable-next-line backlit/catch-rethrows -- Decision 0061 maps response serialization errors to a 500 response. */
    } catch (error) {
      return this.#serverError('the response', error, ctx, tracingData)
    }
  }

  /**
   * Serialize the response as JSON and keep its status code.
   */
  #createJsonReply(response: BacklitResponse): HttpReply {
    return {
      status: response.status,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify(response),
    }
  }

  /**
   * Include the package version in the error response.
   */
  #createErrorResponse(status: number, message: string): ErrorResponse {
    return { backlit: packageJson.version, type: 'error', status, message }
  }

  /**
   * Build the context from the route and HTTP request.
   */
  #createContext(http: HttpData, address: HttpAddress, isPublic: boolean): Context {
    return new Context({
      protocol: 'backlit',
      kind: address.kind,
      resource: address.resource,
      name: address.name,
      args: address.args,
      isPublic,
      http,
    })
  }

  /**
   * Report the error to `onError` and return a 500 response.
   */
  async #serverError(
    step: 'the resolver' | 'the body' | 'the response',
    error: unknown,
    ctx: Context,
    tracingData: HttpHandleTracingData | undefined
  ): Promise<HttpReply> {
    await this.#reportError(step, error, ctx, tracingData)
    return this.#createJsonReply(this.#createErrorResponse(500, 'Server error'))
  }

  /**
   * Log the error, publish it to the active trace and pass it to `onError`.
   */
  async #reportError(
    step: 'the resolver' | 'the body' | 'the middleware chain' | 'the response' | 'the stream',
    error: unknown,
    ctx: Context,
    tracingData: HttpHandleTracingData | undefined = this.#tracingDataOf(ctx)
  ): Promise<void> {
    /**
     * Log only the error class and message because other properties can
     * contain request data. For thrown values that are not errors, log only
     * the type.
     */
    if (debug.enabled) {
      debug(
        'error in %s for %s "%s.%s" (500): %s "%s"',
        step,
        ctx.kind,
        ctx.resource,
        ctx.name,
        error instanceof Error ? error.constructor.name : `non-error ${typeof error}`,
        error instanceof Error ? error.message : ''
      )
    }

    /**
     * Record the error on the active span.
     */
    if (tracingData !== undefined) {
      tracingData.error = error
      httpHandle.error.publish(tracingData)
    }
    await this.#onError(error, ctx)
  }

  /**
   * Return the active trace or `undefined` if the request started without
   * subscribers.
   */
  #tracingDataOf(ctx: Context): HttpHandleTracingData | undefined {
    /**
     * Only HTTP contexts can have a request trace.
     */
    if (ctx.http === undefined) {
      return undefined
    }

    return this.#tracingData.get(ctx.http)
  }

  /**
   * Emit one event per response. If the stream fails, report the error and
   * send a final event with status 500. End the span when the stream
   * finishes, fails or is cancelled.
   */
  #encodeEvents(
    stream: AsyncIterable<BacklitResponse>,
    ctx: Context,
    tracingData: HttpHandleTracingData | undefined
  ): AsyncIterable<string> {
    let hasEnded = false
    const endTrace = () => {
      if (hasEnded) {
        return
      }
      hasEnded = true
      this.#endStreamTrace(tracingData)
    }

    const encode = async function* (self: HttpKernel): AsyncGenerator<string, void, unknown> {
      try {
        for await (const response of stream) {
          yield `data: ${JSON.stringify(response)}\n\n`
        }
        /* oxlint-disable-next-line backlit/catch-rethrows -- The headers have already been sent. Report the stream failure in the last event. */
      } catch (error) {
        try {
          await self.#reportError('the stream', error, ctx, tracingData)
        } catch (reporterError) {
          if (tracingData !== undefined) {
            tracingData.error = reporterError
            httpHandle.error.publish(tracingData)
          }
          throw reporterError
        }
        yield `data: ${JSON.stringify(self.#createErrorResponse(500, 'Server error'))}\n\n`
      } finally {
        endTrace()
      }
    }

    return {
      [Symbol.asyncIterator]: () => {
        const iterator = encode(this)
        return {
          next: () => iterator.next(),
          return: async () => {
            try {
              return await iterator.return()
            } finally {
              endTrace()
            }
          },
          throw: async (error?: unknown) => {
            try {
              return await iterator.throw(error)
            } finally {
              endTrace()
            }
          },
        }
      },
    }
  }

  /**
   * Close the stream’s span with the HTTP status sent in its headers.
   */
  #endStreamTrace(tracingData: HttpHandleTracingData | undefined): void {
    /**
     * No trace was recorded for this request.
     */
    if (tracingData === undefined) {
      return
    }

    tracingData.status = 200
    httpHandle.asyncStart.publish(tracingData)
    httpHandle.asyncEnd.publish(tracingData)
  }
}
