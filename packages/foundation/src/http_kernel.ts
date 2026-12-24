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
import { EmbedId } from './embed_id/main.ts'
import { HttpException, NotFoundException } from './errors.ts'
import { isStream } from './is_stream.ts'
import { responseBuilder } from './response_builder/main.ts'
import { stateQueryParser } from './state/main.ts'
import { httpHandle } from './tracing_channels.ts'
import type {
  CreateContextOptions,
  HandlerAddress,
  HandlerResult,
  HttpData,
  HttpErrorReporter,
  HttpHandleTracingData,
  HttpKernelOptions,
  HttpReply,
  Middleware,
  RawStateRecord,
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
      return this.#toJsonReply(responseBuilder.notFound('No manifest'))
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
   * All failures throw and funnel through `#toErrorResponse`.
   */
  async #handleRequest(http: HttpData, address: HandlerAddress): Promise<HttpReply> {
    let ctx: Context | undefined

    try {
      const executor = await this.#app.resolve(address)

      /**
       * Return 404 when no handler matches the address.
       */
      if (executor === null) {
        debug('unknown %s "%s.%s" (404)', address.kind, address.resource, address.name)
        throw new NotFoundException(`Unknown ${address.kind} "${address.resource}.${address.name}"`)
      }

      const requestCtx = executor.createContext(this.#createContextOptions(http, address))
      ctx = requestCtx
      const input =
        address.kind === 'action' ? await this.#readActionBody(http, address) : undefined

      const rawResult: unknown = await this.#middleware
        .runner()
        .finalHandler(async () => executor.execute(requestCtx, input))
        .errorHandler(async (error: unknown) => this.#toErrorResponse(error, requestCtx))
        .run(async (handler, next) => handler(requestCtx, next))

      return this.#toHttpReply(rawResult, requestCtx)
      /* oxlint-disable-next-line backlit/catch-rethrows -- Decision 0061 converts request failures into Backlit error replies at the HTTP boundary. */
    } catch (error) {
      const errorCtx = ctx ?? this.#createFallbackContext(http, address)
      const errorResponse = await this.#toErrorResponse(error, errorCtx)
      return this.#toJsonReply(errorResponse)
    }
  }

  /**
   * Parse the action request body, converting malformed JSON or form payloads
   * into a self-handled 400 `HttpException`.
   */
  async #readActionBody(http: HttpData, address: HandlerAddress): Promise<unknown> {
    try {
      return await http.body()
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
        throw new HttpException('Bad request', { status: 400 })
      }
      throw error
    }
  }

  /**
   * Validate a handler or middleware result and convert it into an SSE or JSON
   * `HttpReply`.
   */
  #toHttpReply(rawResult: unknown, ctx: Context): HttpReply {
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
     * Reject anything other than a Backlit response or stream.
     */
    if (!responseBuilder.isBacklitResponse(rawResult)) {
      throw new RuntimeException(
        `Handler or middleware for ${ctx.kind} "${ctx.resource}.${ctx.name}" must return a Backlit response`
      )
    }

    return this.#toJsonReply(rawResult)
  }

  /**
   * Serialize the response as JSON and keep its status code.
   */
  #toJsonReply(response: BacklitResponse): HttpReply {
    return {
      status: response.status,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify(response),
    }
  }

  /**
   * Collect shared request context options for a resolved or fallback context.
   */
  #createContextOptions(
    http: HttpData,
    address: HandlerAddress
  ): Pick<
    CreateContextOptions,
    'http' | 'onDefect' | 'sourceZone' | 'embedId' | 'state' | 'embedStates'
  > {
    const onDefect = this.#app.getDefectReporter()
    const sourceZone = this.#parseSourceZone(http, address)
    const stateOptions = this.#parseUrlState(http, address)
    return {
      http,
      ...(onDefect !== undefined && { onDefect }),
      ...(sourceZone !== undefined && { sourceZone }),
      ...stateOptions,
    }
  }

  /**
   * Parse URL state once for view and zone requests, and resolve the zone
   * embed ID from `x-backlit-embed-id` (falling back to the default hashed
   * embed ID for the zone address).
   */
  #parseUrlState(
    http: HttpData,
    address: HandlerAddress
  ): Pick<CreateContextOptions, 'embedId' | 'state' | 'embedStates'> {
    /**
     * Actions do not read URL state or embed ID headers.
     */
    if (address.kind === 'action') {
      const shouldLogIgnoredEmbedId = debug.enabled && http.headers.has('x-backlit-embed-id')
      if (shouldLogIgnoredEmbedId) {
        debug(
          'ignoring x-backlit-embed-id header for %s "%s.%s"',
          address.kind,
          address.resource,
          address.name
        )
      }
      return {}
    }

    const { viewState, embedStates } = stateQueryParser.parse(http.url.search)

    /**
     * View requests receive `v[...]` as `ctx.state` and `e[...]` as `ctx.embedStates`.
     */
    if (address.kind === 'view') {
      const shouldLogIgnoredEmbedId = debug.enabled && http.headers.has('x-backlit-embed-id')
      if (shouldLogIgnoredEmbedId) {
        debug(
          'ignoring x-backlit-embed-id header for %s "%s.%s"',
          address.kind,
          address.resource,
          address.name
        )
      }
      return { state: viewState, embedStates }
    }

    const embedId = this.#resolveZoneEmbedId(http, address)
    const zoneState =
      (Object.hasOwn(embedStates, embedId) ? embedStates[embedId] : undefined) ??
      (Object.create(null) as RawStateRecord)

    return { embedId, state: zoneState, embedStates }
  }

  /**
   * Resolve the embed ID for a zone request from `x-backlit-embed-id`, falling
   * back to the deterministic top-level `EmbedId` hash of the zone address when
   * the header is absent or malformed.
   */
  #resolveZoneEmbedId(http: HttpData, address: HandlerAddress): string {
    const header = http.headers.get('x-backlit-embed-id')
    const hasValidEmbedId = header !== null && EmbedId.isValid(header)

    /**
     * Accept valid `x-backlit-embed-id` header values verbatim.
     */
    if (hasValidEmbedId) {
      debug(
        'using x-backlit-embed-id "%s" for zone "%s.%s"',
        header,
        address.resource,
        address.name
      )
      return header
    }

    /**
     * Log malformed headers without quoting untrusted request values.
     */
    if (header !== null) {
      debug(
        'ignoring malformed x-backlit-embed-id header for zone "%s.%s"',
        address.resource,
        address.name
      )
    }

    return EmbedId.fromAddress({
      resource: address.resource,
      zone: address.name,
      args: address.args,
    }).toString()
  }

  /**
   * Build a private fallback context when a failure occurs before a
   * `HandlerExecutor` creates the request context.
   */
  #createFallbackContext(http: HttpData, address: HandlerAddress): Context {
    return new Context({
      kind: address.kind,
      resource: address.resource,
      name: address.name,
      args: address.args,
      isPublic: false,
      ...this.#createContextOptions(http, address),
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
   * `handle(error, ctx)` methods; all other errors (including failures thrown
   * by custom `report`/`handle` hooks) are reported to `onError` and converted
   * into a 500 response.
   */
  async #toErrorResponse(error: unknown, ctx: Context): Promise<ErrorResponse> {
    let unexpectedError: unknown = error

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
        unexpectedError = handlerError
      }
    }

    /**
     * Log only the error class and message because other properties can
     * contain request data. For thrown values that are not errors, log only
     * the type.
     */
    if (debug.enabled) {
      debug(
        'error for %s "%s.%s" (500): %s "%s"',
        ctx.kind,
        ctx.resource,
        ctx.name,
        unexpectedError instanceof Error
          ? unexpectedError.constructor.name
          : `non-error ${typeof unexpectedError}`,
        unexpectedError instanceof Error ? unexpectedError.message : ''
      )
    }

    await this.#onError(unexpectedError, ctx)
    return responseBuilder.error('Server error', 500)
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
      const errorResponse = await this.#toErrorResponse(error, ctx)
      yield `data: ${JSON.stringify(errorResponse)}\n\n`
    }
  }
}
