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
  HttpAddress,
  HttpErrorReporter,
  HttpHandleTracingData,
  HttpKernelOptions,
  HttpReply,
  Resolution,
} from '../types.ts'

/**
 * The code that each HTTP adapter shares. An adapter maps its framework to
 * `HttpData`, calls `handle` with the address of its route, and writes the
 * reply that `handle` gives.
 *
 * Each HTTP adapter adds two routes to its framework:
 *
 * - `GET <prefix>/views/:resource/:view` renders a view.
 * - `POST <prefix>/actions/:resource/:action` invokes an action.
 *
 * The prefix is `/backlit`. An adapter can let the app change it, as the
 * AdonisJS adapter does with its `prefix` option. Each route gives `handle` an
 * `HttpAddress`: `kind` is `view` or `action`, `resource` is `:resource`, and
 * `name` is `:view` or `:action`.
 *
 * `handle` runs in this order. `App.resolve` finds the address, and an
 * unknown address gives an `error` response with status `404`. For an
 * action, it reads the body with `ctx.http.body()`, and the body is the input
 * of the action. A body that is not valid gives an `error` response with
 * status `400`. Then it runs the middleware chain, which ends in `renderView`
 * or in `invokeAction`.
 *
 * `handle` never rejects, so an adapter writes a reply for each call. An error
 * from the resolver, the body, the chain, a view or an action gives an
 * `error` response with status `500`, and goes to `onError` with the context.
 * A body that is not valid JSON or form data gives the `400`, and does not go
 * to `onError`. For an error of the resolver, the kernel makes the context
 * from the route, with `isPublic: false`. In a stream, the `error` response is
 * the last event. `onError` must not throw: the kernel does not catch an error
 * of `onError`.
 *
 * When the tracing channel `backlit.foundation.http.handle` has subscribers,
 * `handle` traces each call on it. The span of a call that gives one response
 * ends when `handle` gives its reply. The span of a stream ends when the
 * stream ends, is broken or is cancelled. Each error that goes to `onError`
 * is an `error` event of the span. A `404`, a `400` and a `401` show only as
 * `status`.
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

  /**
   * The data of the trace of each call that a subscriber watches, by the
   * context of the call. The error handler of the chain and the events of a
   * stream get only the context, and they publish on the trace with it.
   */
  #tracingData = new WeakMap<Context, HttpHandleTracingData>()

  constructor(app: App, options: HttpKernelOptions) {
    this.#assertOptions(options)
    this.#app = app
    this.#onError = options.onError
    this.#runner = new MiddlewareRunner(options.middleware ?? [], async (error, ctx) => {
      await this.#reportError('the middleware chain', error, ctx)
      return this.#error(500, 'Server error')
    })
  }

  /**
   * Checks the options at run time, because an adapter can pass the options
   * of an app that does not use TypeScript. It throws
   * `InvalidArgumentsException` for a wrong option.
   */
  #assertOptions(options: HttpKernelOptions): void {
    /**
     * `onError` is required, and the kernel calls it
     */
    if (typeof options.onError !== 'function') {
      throw new InvalidArgumentsException(
        'Invalid HttpKernel options. The "onError" option must be a function'
      )
    }

    /**
     * With no `middleware`, the kernel runs no middleware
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
     * The runner calls each item of the list
     */
    const hasNonFunction = options.middleware.some((middleware) => typeof middleware !== 'function')
    if (hasNonFunction) {
      throw new InvalidArgumentsException(
        'Invalid HttpKernel options. Each item of the "middleware" option must be a function'
      )
    }
  }

  /**
   * An `error` response with the release version of the packages.
   */
  #error(status: number, message: string): ErrorResponse {
    return { backlit: packageJson.version, type: 'error', status, message }
  }

  /**
   * The context of one HTTP call, from the route of the adapter. When a
   * subscriber watches the call, the context keeps the data of its trace.
   */
  #context(
    http: HttpData,
    address: HttpAddress,
    isPublic: boolean,
    tracingData: HttpHandleTracingData | undefined
  ): Context {
    const ctx = new Context({
      protocol: 'backlit',
      kind: address.kind,
      resource: address.resource,
      name: address.name,
      isPublic,
      http,
    })
    if (tracingData !== undefined) {
      this.#tracingData.set(ctx, tracingData)
    }
    return ctx
  }

  /**
   * Writes the debug line of an error that becomes the `error` response with
   * status `500`, and gives the error to `onError`.
   */
  async #reportError(
    step: 'the resolver' | 'the body' | 'the middleware chain' | 'the stream',
    error: unknown,
    ctx: Context
  ): Promise<void> {
    /**
     * A line gives the class and the message of the error, and never the
     * error itself, because its other properties can hold the data of the
     * call. A value that is not an `Error` gives only its type.
     */
    if (debug.enabled) {
      debug(
        'error of %s for %s "%s.%s" becomes status 500: %s "%s"',
        step,
        ctx.kind,
        ctx.resource,
        ctx.name,
        error instanceof Error ? error.constructor.name : `non-error ${typeof error}`,
        error instanceof Error ? error.message : ''
      )
    }

    /**
     * The error shows on the span of the call
     */
    const tracingData = this.#tracingData.get(ctx)
    if (tracingData !== undefined) {
      tracingData.error = error
      httpHandle.error.publish(tracingData)
    }
    await this.#onError(error, ctx)
  }

  /**
   * Gives the error to `onError`, and gives the `error` response with status
   * `500`.
   */
  async #serverError(
    step: 'the resolver' | 'the body',
    error: unknown,
    ctx: Context
  ): Promise<HttpReply> {
    await this.#reportError(step, error, ctx)
    return {
      status: 500,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify(this.#error(500, 'Server error')),
    }
  }

  /**
   * One SSE event for each Backlit response of a stream. When the stream
   * throws, the error goes to `onError`, and the last event is an `error`
   * response with status `500`. The span of the call ends when the stream
   * ends, is broken or is cancelled.
   */
  async *#events(stream: AsyncIterable<BacklitResponse>, ctx: Context): AsyncIterable<string> {
    try {
      for await (const response of stream) {
        yield `data: ${JSON.stringify(response)}\n\n`
      }
      // oxlint-disable-next-line backlit/catch-rethrows -- the decision on an error in an HTTP call turns each error of a stream into the last `error` event. The headers are sent, so no other code can answer.
    } catch (error) {
      await this.#reportError('the stream', error, ctx)
      yield `data: ${JSON.stringify(this.#error(500, 'Server error'))}\n\n`
    } finally {
      this.#endStreamTrace(ctx)
    }
  }

  /**
   * Ends the span of a call that gives a stream, with the status `200`.
   */
  #endStreamTrace(ctx: Context): void {
    const tracingData = this.#tracingData.get(ctx)

    /**
     * No subscriber watched the call
     */
    if (tracingData === undefined) {
      return
    }

    tracingData.status = 200
    httpHandle.asyncStart.publish(tracingData)
    httpHandle.asyncEnd.publish(tracingData)
  }

  /**
   * Runs one HTTP call, and gives what the adapter writes. When the tracing
   * channel has subscribers, the call runs through it.
   *
   * @param http - The HTTP data of the call, as the adapter maps it
   * @param address - The address of the route of the adapter
   *
   * @example
   * ```ts
   * const reply = await kernel.handle(http, { kind: 'view', resource: 'invoices', name: 'index' })
   * ```
   */
  async handle(http: HttpData, address: HttpAddress): Promise<HttpReply> {
    /**
     * With no subscriber, the call runs with no trace
     */
    if (!httpHandle.hasSubscribers) {
      return this.#run(http, address, undefined)
    }

    return this.#runTraced(http, address)
  }

  /**
   * Runs one HTTP call through the tracing channel. It publishes the events
   * in the order of `tracePromise`: `start` through `runStores`, so that the
   * spans of a view nest under it, then `end`, an `error` for each error that
   * goes to `onError`, and `asyncStart` and `asyncEnd` when the reply is
   * final. The span of a stream ends in `#events`.
   */
  async #runTraced(http: HttpData, address: HttpAddress): Promise<HttpReply> {
    const tracingData: HttpHandleTracingData = {
      kind: address.kind,
      resource: address.resource,
      name: address.name,
    }

    let reply: HttpReply
    try {
      reply = await httpHandle.start.runStores(tracingData, () => {
        try {
          return this.#run(http, address, tracingData)
        } finally {
          httpHandle.end.publish(tracingData)
        }
      })
    } catch (error) {
      /**
       * Only an error of `onError` rejects. The span ends with that error,
       * as `tracePromise` ends it, and `handle` rejects with it.
       */
      tracingData.error = error
      httpHandle.error.publish(tracingData)
      httpHandle.asyncStart.publish(tracingData)
      httpHandle.asyncEnd.publish(tracingData)
      throw error
    }

    /**
     * The span of a stream ends when the stream ends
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
   * Runs the steps of one HTTP call, and gives what the adapter writes. The
   * context of the call keeps `tracingData` when a subscriber watches it.
   */
  async #run(
    http: HttpData,
    address: HttpAddress,
    tracingData: HttpHandleTracingData | undefined
  ): Promise<HttpReply> {
    let resolution: Resolution
    try {
      resolution =
        address.kind === 'view'
          ? await this.#app.resolve('view', { resource: address.resource, view: address.name })
          : await this.#app.resolve('action', { resource: address.resource, action: address.name })
      // oxlint-disable-next-line backlit/catch-rethrows -- decision 0061 turns each error of the resolver into the `error` response with status `500`, so that `handle` never rejects.
    } catch (error) {
      /**
       * The resolver did not say that the address is public, so the context
       * is private.
       */
      debug(
        'resolver failed for %s "%s.%s", the context has isPublic: false',
        address.kind,
        address.resource,
        address.name
      )
      return this.#serverError(
        'the resolver',
        error,
        this.#context(http, address, false, tracingData)
      )
    }
    if (!resolution.isFound) {
      debug('%s "%s.%s" is not known, status 404', address.kind, address.resource, address.name)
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

    const ctx = this.#context(http, address, resolution.isPublic, tracingData)

    let input: unknown
    if (address.kind === 'action') {
      try {
        input = await http.body()
        // oxlint-disable-next-line backlit/catch-rethrows -- decision 0061 turns each other error of the body into the `error` response with status `500`, so that `handle` never rejects.
      } catch (error) {
        /**
         * The bodyparser adapter rejects as the Fetch API does: with a
         * `SyntaxError` for JSON that is not valid, and with a `TypeError`
         * for form data that is not valid.
         */
        if (error instanceof SyntaxError || error instanceof TypeError) {
          /**
           * The line gives only the class of the error. The message of a
           * `SyntaxError` from `JSON.parse` quotes the body.
           */
          debug(
            'body of %s "%s.%s" is not valid, status 400: %s',
            address.kind,
            address.resource,
            address.name,
            error.constructor.name
          )
          const response = this.#error(400, 'Bad request')
          return {
            status: 400,
            contentType: 'application/vnd.backlit+json',
            body: JSON.stringify(response),
          }
        }
        return this.#serverError('the body', error, ctx)
      }
    }

    const result = await this.#runner.run(ctx, () =>
      address.kind === 'view'
        ? this.#app.renderView(ctx, { resource: address.resource, view: address.name })
        : this.#app.invokeAction(ctx, { resource: address.resource, action: address.name }, input)
    )
    if (isStream(result)) {
      debug(
        '%s "%s.%s" replies with a stream, status 200',
        address.kind,
        address.resource,
        address.name
      )
      return { status: 200, contentType: 'text/event-stream', body: this.#events(result, ctx) }
    }
    return {
      status: result.status,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify(result),
    }
  }
}
