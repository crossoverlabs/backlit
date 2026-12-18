/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ActionTargetAddress,
  BacklitResponse,
  Manifest,
  ViewTargetAddress,
  ZoneTargetAddress,
} from '@usebacklit/protocol'

import type { App } from './app.ts'
import type { Context } from './context.ts'

/**
 * Import the type of `ctx.http` from the same module as the adapter
 * contracts.
 */
export type { HttpData } from './http/http_data.ts'

/**
 * Use these protocol types for middleware results, error responses and the
 * app manifest without importing the protocol package directly.
 */
export type { BacklitResponse, Manifest } from '@usebacklit/protocol'

/**
 * The authenticated user for this call. Declare the properties your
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
   *
   * @param name - The name of the cookie
   *
   * @example
   * ```ts
   * const cookies: CookiesContract = {
   *   get: (name) => request.cookie(name) ?? null,
   *   set,
   *   delete: remove,
   * }
   * ```
   */
  get(name: string): string | null

  /**
   * Set the cookie using the supplied options and the framework’s defaults.
   *
   * @param name - The name of the cookie
   * @param value - The value of the cookie
   * @param options - Cookie options supplied by the caller
   *
   * @example
   * ```ts
   * const cookies: CookiesContract = {
   *   get,
   *   set: (name, value, options) => response.cookie(name, value, options),
   *   delete: remove,
   * }
   * ```
   */
  set(name: string, value: string, options: CookieOptions): void

  /**
   * Delete the cookie at its original path and domain.
   *
   * @param name - The name of the cookie
   * @param options - Original cookie path and domain
   *
   * @example
   * ```ts
   * const cookies: CookiesContract = {
   *   get,
   *   set,
   *   delete: (name, options) => response.clearCookie(name, options),
   * }
   * ```
   */
  delete(name: string, options: DeleteCookieOptions): void
}

/**
 * Expose the request body parsed by the framework.
 */
export interface BodyparserContract {
  /**
   * Return the parsed body so handlers can use the same code for JSON and
   * form data. Follow the Fetch API by rejecting invalid JSON with a
   * `SyntaxError` and invalid form data with a `TypeError`.
   *
   * @example
   * ```ts
   * const bodyparser: BodyparserContract = { body: async () => request.body() }
   * ```
   */
  body(): Promise<unknown>
}

/**
 * An HTTP adapter reads `name` from the route’s `:view`, `:zone` or `:action`
 * parameter. The remaining path segments become `args`.
 */
export type HttpAddress = CallAddress

/**
 * Events on `backlit.foundation.http.handle` identify the handler by kind,
 * resource and name. The kernel sets the HTTP status when the reply is ready
 * or, for a stream, when it ends. The kernel does not attach request data
 * as separate fields. The original error can contain sensitive request data.
 */
export type HttpHandleTracingData = {
  /** Whether the call renders a view, renders a zone or invokes an action. */
  kind: HttpAddress['kind']

  /** Resource name. */
  resource: string

  /** The name of the view, the zone or the action. */
  name: string

  /**
   * Final HTTP status. Streams use 200 even if a later event reports an
   * error.
   */
  status?: number

  /** The error that went to `onError`, set at the `error` event. */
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
 * Reserved for calls over stdio. No properties are defined yet.
 */
export interface StdioData {}

/**
 * Register a protocol through module augmentation. A protocol can use more
 * than one transport. For example, MCP can run over HTTP or stdio.
 *
 * ```ts
 * declare module '@usebacklit/foundation/types' {
 *   interface Protocols {
 *     mcp: 'mcp'
 *   }
 * }
 * ```
 */
export interface Protocols {
  backlit: 'backlit'
}

/** The name of one protocol of the `Protocols` registry. */
export type Protocol = keyof Protocols

/**
 * A handler can return one Backlit response or stream a sequence of complete
 * responses.
 */
export type HandlerResult = BacklitResponse | AsyncIterable<BacklitResponse>

/**
 * Identify a view by resource, view name and arguments. Pass `args: []` for a
 * view without parameters.
 */
export type ViewAddress = Required<Pick<ViewTargetAddress, 'resource' | 'view' | 'args'>>

/**
 * Identify a zone by resource, zone name and arguments. Pass `args: []` for a
 * zone without parameters.
 */
export type ZoneAddress = Required<Pick<ZoneTargetAddress, 'resource' | 'zone' | 'args'>>

/**
 * Identify an action by resource, action name and arguments. Pass `args: []`
 * for an action without parameters.
 */
export type ActionAddress = Required<Pick<ActionTargetAddress, 'resource' | 'action' | 'args'>>

/**
 * `App` uses the same address format for every handler. The `kind` selects a
 * view, zone or action and `name` identifies it within the resource. HTTP
 * adapters pass this address to `HttpKernel.handle`.
 *
 * @example
 * ```ts
 * const address: CallAddress = { kind: 'view', resource: 'invoices', name: 'show', args: ['7'] }
 * ```
 */
export type CallAddress = {
  /** Whether the call renders a view, renders a zone or invokes an action. */
  kind: 'view' | 'zone' | 'action'

  /** Resource name. */
  resource: string

  /** The name of the view, the zone or the action in the resource. */
  name: string

  /** Arguments in path order. */
  args: string[]
}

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
 * The integration supplies this callback to `MiddlewareRunner`. If a step
 * throws, the callback converts the error into the result that the preceding
 * middleware receives from `next()`.
 */
export type ErrorHandler = (error: unknown, ctx: Context) => Promise<HandlerResult>

/**
 * Map parameter names to a tuple of string arguments in declaration order.
 * For example, `['invoiceId', 'lineId']` produces `[string, string]`.
 */
export type GetArgValuesFor<ParamNames extends readonly string[]> = {
  -readonly [Index in keyof ParamNames]: string
}

/**
 * Map each declared parameter name to its string value. For `['id']`,
 * TypeScript permits only `id`. If the names are unknown at compile time, a
 * lookup returns `string | undefined`.
 */
export type GetParamValuesFor<ParamNames extends readonly string[]> =
  string extends ParamNames[number]
    ? Record<string, string | undefined>
    : { readonly [Name in ParamNames[number]]: string }

/**
 * The handler’s declared parameters determine the types of `ctx.args` and
 * `ctx.params`.
 *
 * @example
 * ```ts
 * const show = async (ctx: HandlerContext<['id']>) => findInvoice(ctx.params.id)
 * ```
 */
export type HandlerContext<ParamNames extends readonly string[] = readonly string[]> = Omit<
  Context,
  'args' | 'params'
> & {
  /** Arguments in declaration order. */
  args: GetArgValuesFor<ParamNames>

  /** Arguments keyed by parameter name. */
  params: GetParamValuesFor<ParamNames>
}

/**
 * A view, zone or action that `App` can invoke. Declare the parameter names
 * in `ParamNames` to type `ctx.args` and `ctx.params`.
 */
export interface Handler<ParamNames extends readonly string[] = readonly string[]> {
  /** Whether guests can call the handler. */
  isPublic: boolean

  /**
   * List required parameters in path order. Too few or too many arguments
   * produce a 404 response.
   */
  params: ParamNames

  /**
   * `App` populates `ctx.args` and `ctx.params` before calling the handler.
   * Only actions receive input.
   *
   * @param ctx - The handler’s `Context` with typed arguments and named parameters
   * @param input - The input of an action, or `undefined` for a view or a zone
   *
   * @example
   * ```ts
   * const handler: Handler<['id']> = {
   *   isPublic: false,
   *   params: ['id'],
   *   call: async (ctx, input) => deleteInvoice(ctx.params.id, input),
   * }
   * ```
   */
  call(
    ctx: HandlerContext<ParamNames>,
    input: unknown
  ): Promise<BacklitResponse> | AsyncIterable<BacklitResponse>
}

/**
 * Look up a handler by address. Asynchronous lookups let the resolver load
 * resources on demand.
 */
export interface ResolverContract {
  /**
   * Return the view handler or `null` if the view is unknown.
   *
   * @param address - The address of the view
   *
   * @example
   * ```ts
   * const handler = await resolver.view({ resource: 'invoices', view: 'show', args: ['7'] })
   * ```
   */
  view(address: ViewAddress): Promise<Handler | null>

  /**
   * Return the zone handler or `null` if the zone is unknown.
   *
   * @param address - The address of the zone
   *
   * @example
   * ```ts
   * const handler = await resolver.zone({ resource: 'invoices', zone: 'payments', args: ['7'] })
   * ```
   */
  zone(address: ZoneAddress): Promise<Handler | null>

  /**
   * Return the action handler or `null` if the action is unknown.
   *
   * @param address - The address of the action
   *
   * @example
   * ```ts
   * const handler = await resolver.action({ resource: 'invoices', action: 'delete', args: ['7'] })
   * ```
   */
  action(address: ActionAddress): Promise<Handler | null>
}

/**
 * The result of `App.resolve`. An unknown address is always private.
 */
export type Resolution = {
  /**
   * Whether the handler exists and the argument count matches its parameters.
   */
  isFound: boolean

  /** Whether guests can call the handler. */
  isPublic: boolean
}

/**
 * The options of `App`.
 */
export type AppOptions = {
  /**
   * Client configuration for the first render. The manifest must be
   * JSON-serializable. `App.getManifest()` includes the package version in
   * `backlit`.
   */
  manifest?: Manifest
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
   * @param app - App that handles incoming calls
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
