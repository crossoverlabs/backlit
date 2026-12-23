/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { RuntimeException } from '@poppinss/exception'
import MiddlewareStack from '@poppinss/middleware'
import type { BacklitResponse, ErrorResponse } from '@usebacklit/protocol'

import type { App } from './app.ts'
import { Context } from './context.ts'
import debug from './debug.ts'
import { HttpException } from './errors.ts'
import type { HandlerExecutor } from './handler_executor/main.ts'
import { isStream } from './is_stream.ts'
import { responseBuilder } from './response_builder/main.ts'
import { httpHandle } from './tracing_channels.ts'
import type {
  HandlerAddress,
  HandlerResult,
  HttpData,
  HttpErrorReporter,
  HttpHandleTracingData,
  HttpKernelOptions,
  HttpReply,
  Middleware,
  ZoneAddress,
} from './types.ts'

/**
 * HTTP adapters convert framework requests to `HttpData`, call `handle` and
 * write the reply. Each adapter documents which routes it registers.
 *
 * - `GET <prefix>/manifest` returns the manifest through `manifest()`.
 * - `GET <prefix>/views/:resource/:view/*` renders a view.
 * - `GET <prefix>/zones/:resource/:zone/*` renders a zone.
 * - `POST <prefix>/actions/:resource/:action/*` invokes an action.
 *
 * The default prefix is `/backlit`. Pass `handle` a `HandlerAddress` with the
 * route kind, resource and handler name. Each remaining path segment becomes
 * one argument.
 *
 * The kernel resolves the address first. An unknown address or incorrect
 * argument count returns 404. For actions, the kernel reads `ctx.http.body()`
 * before running middleware. Invalid JSON or form data returns 400 without
 * calling `onError`. The middleware chain ends by calling `execute` on the
 * resolved handler.
 *
 * The kernel reports unexpected errors to `onError` and returns 500. If the
 * resolver fails, the kernel builds a private context from the route. If a
 * stream fails, the last event carries the error. The adapter must ensure
 * `onError` never throws because the kernel lets that exception propagate.
 *
 * Subscribers to `backlit.foundation.http.handle` trace each `handle` call
 * through `tracePromise`. Manifest requests skip tracing.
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
   * Resolves and runs views, zones and actions.
   */
  #app: App

  /**
   * Middleware registered by the adapter, frozen at startup.
   */
  #middleware = new MiddlewareStack<Middleware>()

  /**
   * Receives unexpected errors and the request’s `Context`.
   */
  #onError: HttpErrorReporter

  /**
   * Cached JSON serialization of the manifest.
   */
  #manifestBody: string | null = null

  /**
   * @param app - Resolves and runs views, zones and actions
   * @param options - Middleware and error reporter supplied by the adapter
   */
  constructor(app: App, options: HttpKernelOptions) {
    this.#app = app
    this.#onError = options.onError
    for (const middleware of options.middleware ?? []) {
      this.#middleware.add(middleware)
    }
    this.#middleware.freeze()
    debug('registered middleware count: %d', this.#middleware.all().size)
  }

  /**
   * Return the public manifest with status 200, or 404 if none is configured.
   * This route bypasses middleware, handlers and tracing.
   */
  manifest(): HttpReply {
    const manifest = this.#app.getManifest()
    if (manifest === null) {
      debug('no manifest configured (404)')
      return this.#createErrorReply(404, 'No manifest')
    }

    this.#manifestBody ??= JSON.stringify(manifest)
    debug('serving manifest (200)')
    return {
      status: 200,
      contentType: 'application/vnd.backlit+json',
      body: this.#manifestBody,
    }
  }

  /**
   * Handle a request and return the reply for the adapter to write. Trace
   * the request only when the channel has subscribers.
   */
  async handle(http: HttpData, address: HandlerAddress): Promise<HttpReply> {
    if (!httpHandle.hasSubscribers) {
      return this.#handleRequest(http, address)
    }

    const tracingData: HttpHandleTracingData = {
      kind: address.kind,
      resource: address.resource,
      name: address.name,
    }
    return httpHandle.tracePromise(async () => {
      const reply = await this.#handleRequest(http, address)
      tracingData.status = reply.status
      return reply
    }, tracingData)
  }

  /**
   * Resolve the handler, read action input, run middleware and format the reply.
   */
  async #handleRequest(http: HttpData, address: HandlerAddress): Promise<HttpReply> {
    let executor: HandlerExecutor | null
    try {
      executor = await this.#app.resolve(address)
      /* oxlint-disable-next-line backlit/catch-rethrows -- Decision 0061 maps resolver errors to a 500 response. */
    } catch (error) {
      debug(
        'resolver failed for %s "%s.%s", using a private context',
        address.kind,
        address.resource,
        address.name
      )
      return this.#toServerErrorReply(
        'the resolver',
        error,
        this.#createFallbackContext(http, address)
      )
    }

    /**
     * Return 404 when no handler matches the address.
     */
    if (executor === null) {
      debug('unknown %s "%s.%s" (404)', address.kind, address.resource, address.name)
      return this.#createErrorReply(
        404,
        `Unknown ${address.kind} "${address.resource}.${address.name}"`
      )
    }

    const onDefect = this.#app.getDefectReporter()
    const sourceZone = this.#parseSourceZone(http, address)
    const ctx = executor.createContext({
      http,
      ...(onDefect !== undefined && { onDefect }),
      ...(sourceZone !== undefined && { sourceZone }),
    })
    let input: unknown
    if (address.kind === 'action') {
      try {
        input = await http.body()
        /* oxlint-disable-next-line backlit/catch-rethrows -- Decision 0061 maps body parser errors to 400 or 500 responses. */
      } catch (error) {
        if (error instanceof SyntaxError || error instanceof TypeError) {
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
          return this.#createErrorReply(400, 'Bad request')
        }
        return this.#toServerErrorReply('the body', error, ctx)
      }
    }

    const rawResult: unknown = await this.#middleware
      .runner()
      .finalHandler(async () => executor.execute(ctx, input))
      .errorHandler(async (error: unknown) =>
        this.#toErrorResponse('the middleware chain', error, ctx)
      )
      .run(async (handler, next) => handler(ctx, next))

    const isStreamResult =
      typeof rawResult === 'object' && rawResult !== null && isStream(rawResult as HandlerResult)

    if (isStreamResult) {
      debug('streaming %s "%s.%s" (200)', ctx.kind, ctx.resource, ctx.name)
      return {
        status: 200,
        contentType: 'text/event-stream',
        body: this.#encodeEvents(rawResult as AsyncIterable<BacklitResponse>, ctx),
      }
    }

    /**
     * Report a clear error when middleware or a handler returns anything other
     * than a Backlit response or stream.
     */
    if (!responseBuilder.isBacklitResponse(rawResult)) {
      return this.#toServerErrorReply(
        'the response',
        new RuntimeException(
          `Handler or middleware for ${ctx.kind} "${ctx.resource}.${ctx.name}" must return a Backlit response`
        ),
        ctx
      )
    }

    try {
      return this.#createJsonReply(rawResult)
      /* oxlint-disable-next-line backlit/catch-rethrows -- Decision 0061 maps response serialization errors to a 500 response. */
    } catch (error) {
      return this.#toServerErrorReply('the response', error, ctx)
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
   * Serialize an error response as an HTTP JSON reply.
   */
  #createErrorReply(status: number, message: string): HttpReply {
    return this.#createJsonReply(responseBuilder.error(message, status))
  }

  /**
   * Build a private fallback context for `onError` when the resolver throws
   * before a `HandlerExecutor` exists.
   */
  #createFallbackContext(http: HttpData, address: HandlerAddress): Context {
    const onDefect = this.#app.getDefectReporter()
    const sourceZone = this.#parseSourceZone(http, address)
    return new Context({
      kind: address.kind,
      resource: address.resource,
      name: address.name,
      args: address.args,
      isPublic: false,
      http,
      ...(onDefect !== undefined && { onDefect }),
      ...(sourceZone !== undefined && { sourceZone }),
    })
  }

  /**
   * Parse the `x-backlit-zone` header on action requests into a `ZoneAddress`,
   * omitting `args` when empty. Returns `undefined` for non-action requests or
   * when the header is missing or malformed.
   */
  #parseSourceZone(http: HttpData, address: HandlerAddress): ZoneAddress | undefined {
    /**
     * Ignore the source zone header on non-action requests
     */
    if (address.kind !== 'action') {
      const shouldLogIgnoredHeader = debug.enabled && http.headers.has('x-backlit-zone')
      if (shouldLogIgnoredHeader) {
        debug(
          'ignoring x-backlit-zone header for %s "%s.%s"',
          address.kind,
          address.resource,
          address.name
        )
      }
      return undefined
    }

    const header = http.headers.get('x-backlit-zone')

    /**
     * Ignore requests without a source zone header
     */
    if (header === null) {
      return undefined
    }

    /**
     * Ignore an explicitly empty source zone header
     */
    if (header === '') {
      debug('ignoring malformed x-backlit-zone header: empty value')
      return undefined
    }

    const rawSegments = header.split('/')

    /**
     * Require at least resource and zone segments
     */
    if (rawSegments.length < 2) {
      debug('ignoring malformed x-backlit-zone header: fewer than two segments')
      return undefined
    }

    let segments: string[]
    try {
      segments = rawSegments.map((segment) => decodeURIComponent(segment))
    } catch (error) {
      /**
       * Ignore headers with invalid percent-encoding
       */
      if (error instanceof URIError) {
        debug('ignoring malformed x-backlit-zone header: invalid percent-encoding')
        return undefined
      }
      throw error
    }

    const [resource, zone, ...args] = segments
    const hasEmptyIdentifier =
      resource === undefined || resource === '' || zone === undefined || zone === ''

    /**
     * Require non-empty resource and zone names
     */
    if (hasEmptyIdentifier) {
      debug('ignoring malformed x-backlit-zone header: empty resource or zone')
      return undefined
    }

    debug('parsed source zone "%s.%s" (%d args)', resource, zone, args.length)
    return args.length > 0 ? { resource, zone, args } : { resource, zone }
  }

  /**
   * Convert a thrown error into a protocol `ErrorResponse`. Self-handled
   * exceptions invoke their own optional `report(error, ctx)` and
   * `handle(error, ctx)` methods; all other errors are reported to `onError`
   * and converted into a 500 response.
   */
  async #toErrorResponse(
    step: 'the middleware chain' | 'the stream',
    error: unknown,
    ctx: Context
  ): Promise<ErrorResponse> {
    /**
     * Delegate self-handled exceptions to their own report and handle hooks.
     */
    if (HttpException.isSelfHandled(error)) {
      try {
        if (typeof error.report === 'function') {
          await error.report(error, ctx)
        }
        return await error.handle(error, ctx)
        /* oxlint-disable-next-line backlit/catch-rethrows -- A failing custom error hook falls back to onError and a 500 response. */
      } catch (handlerError) {
        await this.#reportError(step, handlerError, ctx)
        return responseBuilder.error('Server error', 500)
      }
    }

    await this.#reportError(step, error, ctx)
    return responseBuilder.error('Server error', 500)
  }

  /**
   * Report an unexpected error to `onError` and return a 500 HTTP reply.
   */
  async #toServerErrorReply(
    step: 'the resolver' | 'the body' | 'the response',
    error: unknown,
    ctx: Context
  ): Promise<HttpReply> {
    await this.#reportError(step, error, ctx)
    return this.#createErrorReply(500, 'Server error')
  }

  /**
   * Log the error and pass it to `onError`.
   */
  async #reportError(
    step: 'the resolver' | 'the body' | 'the middleware chain' | 'the response' | 'the stream',
    error: unknown,
    ctx: Context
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

    await this.#onError(error, ctx)
  }

  /**
   * Emit one SSE event per response. If the stream fails, self-handled
   * exceptions emit their own error event and unexpected errors report to
   * `onError` and emit a final 500 event.
   */
  async *#encodeEvents(
    stream: AsyncIterable<BacklitResponse>,
    ctx: Context
  ): AsyncIterable<string> {
    try {
      for await (const response of stream) {
        yield `data: ${JSON.stringify(response)}\n\n`
      }
      /* oxlint-disable-next-line backlit/catch-rethrows -- The headers have already been sent. Report the stream failure in the last event. */
    } catch (error) {
      const errorResponse = await this.#toErrorResponse('the stream', error, ctx)
      yield `data: ${JSON.stringify(errorResponse)}\n\n`
    }
  }
}
