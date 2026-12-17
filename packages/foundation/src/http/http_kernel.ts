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
  CallResult,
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
 * The kernel serves four routes. An HTTP adapter adds to its framework each
 * route that it supports. Each adapter says in its own docs which routes it
 * adds.
 *
 * - `GET <prefix>/manifest` gives the manifest, through `manifest`.
 * - `GET <prefix>/views/:resource/:view/*` renders a view.
 * - `GET <prefix>/zones/:resource/:zone/*` renders a zone.
 * - `POST <prefix>/actions/:resource/:action/*` invokes an action.
 *
 * The prefix is `/backlit`. An adapter can let the app change it, as the
 * AdonisJS adapter does with its `prefix` option. Each route of a view, a
 * zone or an action gives `handle` an `HttpAddress`: `kind` is `view`, `zone`
 * or `action`, `resource` is `:resource`, `name` is `:view`, `:zone` or
 * `:action`, and `args` holds the rest of the path, one segment for each arg.
 *
 * `handle` runs in this order. `App.resolve` finds the address, and an
 * unknown address, or an address whose count of args differs from the count
 * of the params of its handler, gives an `error` response with status `404`.
 * For an action, it reads the body with `ctx.http.body()`, and the body is
 * the input of the action. A view and a zone read no body. A body that is not
 * valid gives an `error` response with status `400`. Then it runs the
 * middleware chain, which ends in `renderView`, `renderZone` or
 * `invokeAction`.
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
   * The app that resolves and runs the views and the actions
   */
  #app: App

  /**
   * The runner of the middleware list of the adapter
   */
  #runner: MiddlewareRunner

  /**
   * Gets each error that becomes the `error` response with status `500`
   */
  #onError: HttpErrorReporter

  /**
   * The data of the trace of each call that a subscriber watches, by the HTTP
   * data of the call. Each step that publishes on the trace gets the HTTP
   * data, or the context that holds it in `ctx.http`.
   */
  #tracingData = new WeakMap<HttpData, HttpHandleTracingData>()

  /**
   * @param app - The app that resolves and runs the views and the actions
   * @param options - The middleware list of the adapter, and the reporter of
   *   each error that becomes the `error` response with status `500`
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
   * Gives the reply of the manifest route: the manifest of the app with
   * status `200`, or an `error` response with status `404` when the app has
   * no manifest. The manifest is public. It runs no middleware and no
   * handler, and it is not traced.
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
      debug('manifest is not set, status 404')
      return this.#json(this.#error(404, 'No manifest'))
    }

    debug('manifest replies with status 200')
    return {
      status: 200,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify(manifest),
    }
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
   * const reply = await kernel.handle(http, {
   *   kind: 'view',
   *   resource: 'invoices',
   *   name: 'show',
   *   args: ['7'],
   * })
   * ```
   */
  async handle(http: HttpData, address: HttpAddress): Promise<HttpReply> {
    return this.#trace(http, address, async () => {
      const resolved = await this.#resolve(http, address)

      /**
       * An unknown address, or an error of the resolver, ends the call
       */
      if ('reply' in resolved) {
        return resolved.reply
      }

      const ctx = this.#context(http, address, resolved.resolution.isPublic)
      const read = await this.#readInput(http, ctx, address)

      /**
       * A body that is not valid, or an error of the body, ends the call
       */
      if ('reply' in read) {
        return read.reply
      }

      const result = await this.#run(ctx, address, read.input)
      return this.#toReply(result, ctx)
    })
  }

  /**
   * Runs the steps of one HTTP call. With no subscriber on the tracing
   * channel, it runs them with no trace.
   *
   * With a subscriber, it publishes the events in the order of
   * `tracePromise`: `start` through `runStores`, so that the spans of a view
   * nest under it, then `end`, an `error` for each error that goes to
   * `onError`, and `asyncStart` and `asyncEnd` when the reply is final. The
   * span of a stream ends in `#events`.
   */
  async #trace(
    http: HttpData,
    address: HttpAddress,
    steps: () => Promise<HttpReply>
  ): Promise<HttpReply> {
    /**
     * With no subscriber, the call runs with no trace
     */
    if (!httpHandle.hasSubscribers) {
      return steps()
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
          return steps()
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
   * Finds the address of the call. It gives the resolution of a known
   * address, or the reply of the `404` for an unknown address, or the reply
   * of the `500` for an error of the resolver.
   */
  async #resolve(
    http: HttpData,
    address: HttpAddress
  ): Promise<{ resolution: Resolution } | { reply: HttpReply }> {
    let resolution: Resolution
    try {
      resolution = await this.#resolveAddress(address)
      /* oxlint-disable-next-line backlit/catch-rethrows -- decision 0061 turns each error of the resolver into the `error` response with status `500`, so that `handle` never rejects. */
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
      const reply = await this.#serverError(
        'the resolver',
        error,
        this.#context(http, address, false)
      )
      return { reply }
    }

    /**
     * The resolver does not know the address
     */
    if (!resolution.isFound) {
      debug('%s "%s.%s" is not known, status 404', address.kind, address.resource, address.name)
      const response = this.#error(
        404,
        `Unknown ${address.kind} "${address.resource}.${address.name}"`
      )
      return { reply: this.#json(response) }
    }

    return { resolution }
  }

  /**
   * Asks the app whether the address of the route exists, by its kind.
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
   * Reads the input of the call. A view and a zone have no input. For an action, it
   * gives the body, or the reply of the `400` for a body that is not valid,
   * or the reply of the `500` for another error of the body.
   */
  async #readInput(
    http: HttpData,
    ctx: Context,
    address: HttpAddress
  ): Promise<{ input: unknown } | { reply: HttpReply }> {
    /**
     * A view and a zone read no body. Each other kind reads it, as
     * `#resolveAddress` and `#callEntryPoint` run each other kind as an action
     */
    const hasNoBody = address.kind === 'view' || address.kind === 'zone'
    if (hasNoBody) {
      return { input: undefined }
    }

    try {
      return { input: await http.body() }
      /* oxlint-disable-next-line backlit/catch-rethrows -- decision 0061 turns each other error of the body into the `error` response with status `500`, so that `handle` never rejects. */
    } catch (error) {
      /**
       * The bodyparser adapter rejects as the Fetch API does: with a
       * `SyntaxError` for JSON that is not valid, and with a `TypeError` for
       * form data that is not valid.
       */
      const isBodyNotValid = error instanceof SyntaxError || error instanceof TypeError
      if (isBodyNotValid) {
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
        return { reply: this.#json(this.#error(400, 'Bad request')) }
      }

      return { reply: await this.#serverError('the body', error, ctx) }
    }
  }

  /**
   * Runs the middleware chain, which ends in `renderView`, `renderZone` or
   * `invokeAction`, and gives its result.
   */
  async #run(ctx: Context, address: HttpAddress, input: unknown): Promise<CallResult> {
    return this.#runner.run(ctx, () => this.#callEntryPoint(ctx, address, input))
  }

  /**
   * Calls the entry point of the app for the kind of the address.
   */
  async #callEntryPoint(ctx: Context, address: HttpAddress, input: unknown): Promise<CallResult> {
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
   * Gives the reply of the result of the chain: the JSON reply of one
   * response, or the stream of SSE events with status `200`.
   */
  #toReply(result: CallResult, ctx: Context): HttpReply {
    /**
     * A stream gives one SSE event for each response
     */
    if (isStream(result)) {
      debug('%s "%s.%s" replies with a stream, status 200', ctx.kind, ctx.resource, ctx.name)
      return { status: 200, contentType: 'text/event-stream', body: this.#events(result, ctx) }
    }

    return this.#json(result)
  }

  /**
   * Builds the reply of one Backlit response: its status, the Backlit media
   * type, and the response as JSON.
   */
  #json(response: BacklitResponse): HttpReply {
    return {
      status: response.status,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify(response),
    }
  }

  /**
   * An `error` response with the release version of the packages.
   */
  #error(status: number, message: string): ErrorResponse {
    return { backlit: packageJson.version, type: 'error', status, message }
  }

  /**
   * The context of one HTTP call, from the route of the adapter.
   */
  #context(http: HttpData, address: HttpAddress, isPublic: boolean): Context {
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
   * Gives the error to `onError`, and gives the reply of the `error`
   * response with status `500`.
   */
  async #serverError(
    step: 'the resolver' | 'the body',
    error: unknown,
    ctx: Context
  ): Promise<HttpReply> {
    await this.#reportError(step, error, ctx)
    return this.#json(this.#error(500, 'Server error'))
  }

  /**
   * Writes the debug line of an error that becomes the `error` response with
   * status `500`, publishes it on the trace, and gives it to `onError`.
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
    const tracingData = this.#tracingDataOf(ctx)
    if (tracingData !== undefined) {
      tracingData.error = error
      httpHandle.error.publish(tracingData)
    }
    await this.#onError(error, ctx)
  }

  /**
   * The data of the trace of a call, or `undefined` when no subscriber
   * watches it.
   */
  #tracingDataOf(ctx: Context): HttpHandleTracingData | undefined {
    /**
     * The kernel makes each context with `http`
     */
    if (ctx.http === undefined) {
      return undefined
    }

    return this.#tracingData.get(ctx.http)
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
      /* oxlint-disable-next-line backlit/catch-rethrows -- the decision on an error in an HTTP call turns each error of a stream into the last `error` event. The headers are sent, so no other code can answer. */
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
    const tracingData = this.#tracingDataOf(ctx)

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
}
