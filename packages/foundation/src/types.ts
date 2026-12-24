/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  BacklitResponse,
  ErrorResponse,
  Manifest,
  RawStateRecord,
  ZoneAddress,
} from '@usebacklit/protocol'

import type { App } from './app.ts'
import type { Context } from './context.ts'

/**
 * HTTP request data exposed through `ctx.http`.
 */
export type HttpData = {
  /** The method of the request, such as `GET` or `POST`. */
  method: string

  /** The URL of the request. */
  url: URL

  /** Request headers. Header names are case-insensitive. */
  headers: Headers

  /** The client IP address resolved by the framework using its trusted proxy settings. */
  ip: string | undefined

  /** Request cookies. The framework handles signing and defaults. */
  cookies: CookiesContract

  /**
   * Return the parsed request body. Reject with a `SyntaxError` for invalid
   * JSON and a `TypeError` for invalid form data, following the Fetch API.
   */
  body: () => Promise<unknown>

  /** The original framework request or context. */
  raw: unknown
}

/**
 * Re-export protocol types used by Foundation’s public API (middleware,
 * response builder, self-handled errors, manifest and zone addresses).
 */
export type {
  ActionResponse,
  ActionSuccessResponse,
  BacklitResponse,
  EmbedNode,
  ErrorResponse,
  Manifest,
  RawStateRecord,
  RawStateValue,
  RedirectResponse,
  RefreshResponse,
  Slot,
  SuccessResponse,
  ViewResponse,
  ViewSuccessResponse,
  ZoneAddress,
  ZoneNode,
  ZoneResponse,
  ZoneSuccessResponse,
} from '@usebacklit/protocol'

/**
 * Contract for exceptions that convert themselves into a protocol
 * `ErrorResponse` (and optionally perform custom reporting) when caught by
 * `HttpKernel`.
 */
export interface SelfHandledException {
  /**
   * Convert this exception into a protocol `ErrorResponse`.
   */
  handle(error: this, ctx: Context): ErrorResponse | Promise<ErrorResponse>

  /**
   * Optional custom reporting hook invoked before `handle`. When omitted on a
   * self-handled exception, `HttpKernel` skips `onError`.
   */
  report?(error: this, ctx: Context): void | Promise<void>
}

/**
 * The authenticated user for this request. Declare the properties your
 * application adds to `ctx.user` through module augmentation.
 *
 * ```ts
 * declare module '@usebacklit/sdk' {
 *   interface User {
 *     id: number
 *     email: string
 *   }
 * }
 * ```
 */
export interface User {}

/**
 * Options for `ctx.http.cookies.set`. Backlit forwards only the options you
 * supply. The framework applies its own defaults and handles signing and
 * encryption.
 */
export type CookieOptions = {
  /** Cookie lifetime in seconds. */
  maxAge?: number

  /** The date when the cookie expires. */
  expires?: Date

  /** Request path that scopes the cookie. */
  path?: string

  /** Domain that receives the cookie. */
  domain?: string

  /** Whether the browser sends the cookie only over HTTPS. */
  secure?: boolean

  /** Whether to prevent JavaScript on the page from reading the cookie. */
  httpOnly?: boolean

  /** Whether the browser sends the cookie with a request from another site. */
  sameSite?: 'strict' | 'lax' | 'none'
}

/**
 * To delete a cookie, use the same path and domain you used to set it.
 */
export type DeleteCookieOptions = {
  /** Path used when setting the cookie. */
  path?: string

  /** Domain used when setting the cookie. */
  domain?: string
}

/**
 * Implement these methods to use your framework’s cookie storage, signing and
 * encryption.
 */
export interface CookiesContract {
  /**
   * Return the cookie value or `null` if the request has no such cookie.
   */
  get(name: string): string | null

  /**
   * Set the cookie using the supplied options and the framework’s defaults.
   */
  set(name: string, value: string, options?: CookieOptions): void

  /**
   * Delete the cookie at its original path and domain.
   */
  delete(name: string, options?: DeleteCookieOptions): void
}

/**
 * Whether a handler renders a view, renders a zone or invokes an action.
 */
export type HandlerKind = 'view' | 'zone' | 'action'

/**
 * Identify a view, zone or action handler and its path arguments.
 *
 * @example
 * ```ts
 * const address: HandlerAddress = { kind: 'view', resource: 'invoices', name: 'show', args: ['7'] }
 * ```
 */
export type HandlerAddress = {
  /** Whether the handler renders a view, renders a zone or invokes an action. */
  kind: HandlerKind

  /** Resource name. */
  resource: string

  /** The name of the view, the zone or the action in the resource. */
  name: string

  /** Arguments in path order. */
  args: string[]
}

/**
 * Events on `backlit.foundation.http.handle` identify the handler by kind,
 * resource and name. The kernel sets the HTTP status when `HttpKernel.handle`
 * returns the reply. The kernel does not attach request data as separate
 * fields.
 */
export type HttpHandleTracingData = {
  /** Whether the request renders a view, renders a zone or invokes an action. */
  kind: HandlerKind

  /** Resource name. */
  resource: string

  /** The name of the view, the zone or the action in the resource. */
  name: string

  /**
   * HTTP status of the reply returned by `HttpKernel.handle`. Streams use 200.
   */
  status?: number

  /** The error if `HttpKernel.handle` rejects (for example, when `onError` throws). */
  error?: unknown
}

/**
 * If the request or response stream fails, `onError` receives the error and the request’s `Context`.
 */
export type HttpErrorReporter = (error: unknown, ctx: Context) => void | Promise<void>

/**
 * Configure request middleware and error reporting for the HTTP kernel.
 */
export type HttpKernelOptions = {
  /** Middleware in execution order. */
  middleware?: Middleware[]

  /** Called for unexpected errors, including failures after streaming starts. */
  onError: HttpErrorReporter
}

/**
 * The HTTP adapter sends a single response as JSON or a stream as server-sent
 * events (SSE).
 *
 * For a stream, set `Content-Type: text/event-stream` and `Cache-Control:
 * no-cache`. Write each event as the iterator yields it. If the client
 * disconnects, call `return()` on the iterator to stop the producer.
 */
export type HttpReply =
  | { status: number; contentType: 'application/vnd.backlit+json'; body: string }
  | { status: 200; contentType: 'text/event-stream'; body: AsyncIterable<string> }

/**
 * A handler can return one Backlit response or stream a sequence of complete
 * responses.
 */
export type HandlerResult = BacklitResponse | AsyncIterable<BacklitResponse>

/**
 * Run the remaining middleware and return its result. A second call skips the
 * chain and returns `undefined`.
 */
export type NextFn = () => Promise<HandlerResult>

/**
 * Middleware can update the context before calling `next()` and inspect or
 * replace the result afterward. Return a response without calling `next()` to
 * skip the remaining middleware and the handler.
 *
 * For a stream, `next()` resolves to the iterable before the first response
 * is sent. Wrap the iterable to run code when the stream ends.
 */
export type Middleware = (ctx: Context, next: NextFn) => Promise<HandlerResult>

/**
 * A matched view, zone or action handler ready to execute.
 */
export type ResolvedHandler = {
  /** Whether guests can run the handler. */
  readonly isPublic: boolean

  /**
   * Optional path parameter names in argument order used by `HandlerExecutor`
   * to populate `ctx.params`.
   */
  readonly params?: readonly string[]

  /**
   * Run the handler with the request context and optional action input.
   *
   * @param ctx - The `Context` for this request
   * @param input - The input of an action, or `undefined` for a view or a zone
   *
   * @example
   * ```ts
   * const result = await handler.execute(ctx)
   * ```
   */
  execute(ctx: Context, input?: unknown): Promise<HandlerResult> | HandlerResult
}

/**
 * Options passed when creating a `Context`.
 */
export type CreateContextOptions = {
  /** Whether the handler renders a view, renders a zone or invokes an action. */
  kind: HandlerKind

  /** Resource name. */
  resource: string

  /** The name of the view, the zone or the action in the resource. */
  name: string

  /** Path arguments in declaration order. Defaults to an empty array. */
  args?: string[]

  /** Whether guests can run the handler. */
  isPublic: boolean

  /** HTTP request data when handling an HTTP request. */
  http?: HttpData

  /** Authenticated user, if already known before middleware runs. */
  user?: User

  /** Callback that receives recoverable defects reported during the request. */
  onDefect?: DefectReporter

  /** Enclosing zone address when an action was invoked from inside a zone. */
  sourceZone?: ZoneAddress

  /** Stable embed identifier for this execution when running as an embedded zone. */
  embedId?: string

  /** Raw URL or transport state for this handler. Defaults to an empty null-prototype object. */
  state?: RawStateRecord

  /** Raw per-embed state slices keyed by embed ID. Defaults to an empty null-prototype object. */
  embedStates?: Readonly<Record<string, RawStateRecord>>
}

/**
 * Parsed URL state extracted from a query string into view state (`v[...]`)
 * and per-embed state slices (`e[embedId][...]`).
 */
export type ParsedUrlState = {
  /** Raw view state extracted from `v[...]`. */
  viewState: RawStateRecord

  /** Raw per-embed state slices extracted from `e[embedId][...]`. */
  embedStates: Record<string, RawStateRecord>
}

/**
 * Options for `StateQueryParser`.
 */
export type StateQueryParserOptions = {
  /**
   * Maximum nesting depth allowed within `v[...]` and each `e[embedId][...]`
   * state record. Defaults to `8`.
   */
  maxDepth?: number
}

/**
 * Look up a handler by address. Asynchronous lookups let the resolver load
 * resources on demand.
 */
export interface ResolverContract {
  /**
   * Return the matched handler or `null` if the address is unknown or its
   * arguments do not match.
   *
   * @param address - The address of the view, zone or action
   *
   * @example
   * ```ts
   * const handler = await resolver.resolve({
   *   kind: 'view',
   *   resource: 'invoices',
   *   name: 'show',
   *   args: ['7'],
   * })
   * ```
   */
  resolve(address: HandlerAddress): Promise<ResolvedHandler | null>
}

/**
 * A recoverable problem in request data or setup reported through
 * `ctx.reportDefect`.
 */
export type Defect = {
  /** Human-readable description of the defect. */
  message: string
}

/**
 * Receives each defect reported on a request along with the request’s
 * `Context`.
 */
export type DefectReporter = (defect: Defect, ctx: Context) => void

/**
 * The options of `App`.
 */
export type AppOptions = {
  /**
   * Client configuration for the first render.
   */
  manifest?: Manifest

  /**
   * Receives every defect reported on a request through `ctx.reportDefect`.
   * When omitted, defects are written with `console.warn`.
   */
  onDefect?: DefectReporter
}

/**
 * When you call `app.mount(adapter)`, the adapter receives the app through
 * `attach`. It can then register routes or start listening for calls.
 *
 * @example
 * ```ts
 * app.mount(adonisjs(router, { middleware }))
 * ```
 */
export interface AdapterContract {
  /**
   * Connect the integration to the Backlit app.
   *
   * @param app - App that handles incoming requests
   *
   * @example
   * ```ts
   * const adapter: AdapterContract = {
   *   attach: (app) => router.backlit(app),
   * }
   * ```
   */
  attach(app: App): void
}
