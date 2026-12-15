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
 * `ctx.http` is the class `HttpData`. The subpath `./types` gives its type
 * too, so that the context and the adapters name it from one place.
 */
export type { HttpData } from './http/http_data.ts'

/**
 * `BacklitResponse` and `Manifest` of `protocol`. `CallResult`, `Middleware`
 * and `ErrorHandler` give a `BacklitResponse`, `AppOptions` takes the
 * `Manifest`, and `App.getManifest` gives it. So a consumer types the
 * response of a middleware or an error handler, and the manifest, with no
 * import of `protocol`.
 */
export type { BacklitResponse, Manifest } from '@usebacklit/protocol'

/**
 * The person who makes the call. An app adds its fields by merging them into
 * this interface:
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
 * The options of `ctx.http.cookies.set`. Each one is optional. Backlit passes
 * only the options that the author gives, and the framework adds its own
 * defaults, signing and encryption.
 */
export type CookieOptions = {
  /** The life of the cookie, in seconds. */
  maxAge?: number

  /** The date when the cookie expires. */
  expires?: Date

  /** The path of the URLs that get the cookie. */
  path?: string

  /** The domain of the URLs that get the cookie. */
  domain?: string

  /** Whether the browser sends the cookie only over HTTPS. */
  secure?: boolean

  /** Whether the cookie is hidden from the JavaScript of the page. */
  httpOnly?: boolean

  /** Whether the browser sends the cookie with a request from another site. */
  sameSite?: 'strict' | 'lax' | 'none'
}

/**
 * The options of `ctx.http.cookies.delete`. A browser removes a cookie only
 * when its `path` and its `domain` match the ones that set it.
 */
export type DeleteCookieOptions = {
  /** The path that set the cookie. */
  path?: string

  /** The domain that set the cookie. */
  domain?: string
}

/**
 * The contract with which an adapter reads and writes the cookies of its
 * framework. The framework signs and encrypts the values.
 */
export interface CookiesContract {
  /**
   * Gives the value of a cookie, as the framework reads it, or `null` when
   * the cookie is not set.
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
   * Sets a cookie with the options of the author. The framework adds its own
   * defaults.
   *
   * @param name - The name of the cookie
   * @param value - The value of the cookie
   * @param options - The options of the author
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
   * Deletes a cookie. The `path` and the `domain` must match the ones that
   * set it.
   *
   * @param name - The name of the cookie
   * @param options - The `path` and the `domain` that set the cookie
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
 * The contract with which an adapter reads the body of its framework, as the
 * framework parsed it.
 */
export interface BodyparserContract {
  /**
   * Gives the body, as the framework parsed it. It gives the same kind of
   * value for JSON and for form data, so the caller does not know which one
   * the client sent. As the Fetch API does, it rejects with a `SyntaxError`
   * when the body is not valid JSON, and with a `TypeError` when the body is
   * not valid form data.
   *
   * @example
   * ```ts
   * const bodyparser: BodyparserContract = { body: async () => request.body() }
   * ```
   */
  body(): Promise<unknown>
}

/**
 * The address of an HTTP call, as the route of the adapter gives it: `name`
 * is the `:view`, the `:zone` or the `:action` parameter of the route, and
 * `args` comes from the rest of the path. It is the `CallAddress` of `App`.
 */
export type HttpAddress = CallAddress

/**
 * The data of the trace of one HTTP call, on the tracing channel
 * `backlit.foundation.http.handle`. It has the address of the call at the
 * start, and `status` at the end. It never has the body, a cookie, a header
 * or the user.
 */
export type HttpHandleTracingData = {
  /** Whether the call renders a view, renders a zone or invokes an action. */
  kind: HttpAddress['kind']

  /** The resource of the address. */
  resource: string

  /** The name of the view, the zone or the action. */
  name: string

  /**
   * The HTTP status of the reply, set when the reply is final. A stream has
   * the status `200`.
   */
  status?: number

  /** The error that went to `onError`, set at the `error` event. */
  error?: unknown
}

/**
 * Gets each error that the HTTP kernel turns into an `error` response with
 * status `500`, and the context of the call.
 */
export type HttpErrorReporter = (error: unknown, ctx: Context) => void | Promise<void>

/**
 * The options of `HttpKernel`. The kernel runs the middleware in the order of
 * the list.
 */
export type HttpKernelOptions = {
  /** The middleware list, in the order that it runs. */
  middleware?: Middleware[]

  /** Gets each error that becomes the `error` response with status `500`. */
  onError: HttpErrorReporter
}

/**
 * What the adapter writes for an HTTP call. One response is a JSON string. A
 * stream is one SSE event for each Backlit response.
 *
 * The adapter sends a stream with the headers
 * `content-type: text/event-stream` and `cache-control: no-cache`. It writes
 * each event when the iterator of `body` gives it. When the client goes away,
 * the adapter stops the iterator with `return()`, so the view or the action
 * stops too.
 */
export type HttpReply =
  | { status: number; contentType: 'application/vnd.backlit+json'; body: string }
  | { status: 200; contentType: 'text/event-stream'; body: AsyncIterable<string> }

/**
 * The data of a call that came over stdio. Its members are not settled yet.
 */
export interface StdioData {}

/**
 * The open registry of the protocols of a call. The transport and the
 * protocol are separate facts: MCP can come over HTTP or stdio, and HTTP can
 * carry the Backlit protocol or MCP.
 *
 * An integration adds the name of its protocol by merging it into this
 * interface:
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
 * What a call gives: one Backlit response, or a stream of whole Backlit
 * responses. The author of the view or the action decides which.
 */
export type CallResult = BacklitResponse | AsyncIterable<BacklitResponse>

/**
 * The address of a view: `{ resource, view, args }`. It takes its fields from
 * the view target of the protocol. The core needs each arg, so `args` is
 * required here.
 */
export type ViewAddress = Required<Pick<ViewTargetAddress, 'resource' | 'view' | 'args'>>

/**
 * The address of a zone: `{ resource, zone, args }`. It takes its fields from
 * the zone target of the protocol. The core needs each arg, so `args` is
 * required here.
 */
export type ZoneAddress = Required<Pick<ZoneTargetAddress, 'resource' | 'zone' | 'args'>>

/**
 * The address of an action: `{ resource, action, args }`. It takes its fields
 * from the action target of the protocol. The core needs each arg, so `args`
 * is required here.
 */
export type ActionAddress = Required<Pick<ActionTargetAddress, 'resource' | 'action' | 'args'>>

/**
 * The address of a call of each kind, with the name of the view, the zone or
 * the action in `name`. `App` turns the address of each entry point into it,
 * so that one step finds and runs each kind. An HTTP adapter gives it to
 * `HttpKernel.handle` as `HttpAddress`.
 *
 * @example
 * ```ts
 * const address: CallAddress = { kind: 'view', resource: 'invoices', name: 'show', args: ['7'] }
 * ```
 */
export type CallAddress = {
  /** Whether the call renders a view, renders a zone or invokes an action. */
  kind: 'view' | 'zone' | 'action'

  /** The resource of the address. */
  resource: string

  /** The name of the view, the zone or the action in the resource. */
  name: string

  /** The values of the params, in their order. */
  args: string[]
}

/**
 * Runs the rest of the chain, and gives its result. A second call does
 * nothing and returns `undefined`.
 */
export type NextFn = () => Promise<CallResult>

/**
 * A middleware wraps a call. It can add to the context and call `next()`. It
 * can return a Backlit response and not call `next()`, and then the view or
 * the action does not run. It can read or replace the result after `next()`.
 *
 * When the call streams, `next()` returns the iterable before a response is
 * sent. A middleware that needs the end of the stream wraps the iterable
 * itself.
 */
export type Middleware = (ctx: Context, next: NextFn) => Promise<CallResult>

/**
 * Turns an error that the middleware chain throws into a result. The
 * integration gives it to `MiddlewareRunner`, and chooses the response for
 * an error. The middleware before the failed step gets this result from
 * `next()`.
 */
export type ErrorHandler = (error: unknown, ctx: Context) => Promise<CallResult>

/**
 * The values of the args of a handler, in the order of the names of its
 * params. A list of known names gives a tuple of the same length, such as
 * `[string, string]` for `['invoiceId', 'lineId']`.
 */
export type GetArgValuesFor<ParamNames extends readonly string[]> = {
  -readonly [Index in keyof ParamNames]: string
}

/**
 * The values of the args of a handler, by the names of its params. A list of
 * known names gives one key for each name, such as `{ id: string }` for
 * `['id']`, so that a name that the handler does not declare is refused. A
 * list of names that are not known gives each name as `string | undefined`.
 */
export type GetParamValuesFor<ParamNames extends readonly string[]> =
  string extends ParamNames[number]
    ? Record<string, string | undefined>
    : { readonly [Name in ParamNames[number]]: string }

/**
 * The context that a handler gets. It is the `Context` of the call, with
 * `args` and `params` typed from the names of the params of the handler.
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
  /** The values of the args, in the order of the names of the params. */
  args: GetArgValuesFor<ParamNames>

  /** The values of the args, by the names of the params. */
  params: GetParamValuesFor<ParamNames>
}

/**
 * One view, one zone or one action, as the core runs it. `ParamNames` gives
 * the names of its params, so that `ctx.params` and `ctx.args` are typed
 * from them.
 */
export interface Handler<ParamNames extends readonly string[] = readonly string[]> {
  /** Whether the view, the zone or the action runs with no user. */
  isPublic: boolean

  /**
   * The names of the params, in their order. Each param is required. The core
   * gives a `404` for an address whose count of args differs.
   */
  params: ParamNames

  /**
   * Runs the view, the zone or the action. A view and a zone get `undefined`
   * as their input. The core fills `ctx.args` and `ctx.params` before it
   * calls this method.
   *
   * @param ctx - The context of the call, with `args` and `params` typed from
   *   the names of the params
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
 * Finds the handler of an address. Each method gives `null` for an address
 * that it does not know. Each method is async, so that a resource can load
 * lazily.
 */
export interface Resolver {
  /**
   * Gives the handler of a view, or `null` for a view that it does not know.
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
   * Gives the handler of a zone, or `null` for a zone that it does not know.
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
   * Gives the handler of an action, or `null` for an action that it does not
   * know.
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
 * What `App.resolve` gives for an address. `isPublic` is `false` when the
 * address is not found.
 */
export type Resolution = {
  /**
   * Whether the resolver knows the address, and the count of its args is the
   * count of the params of its handler.
   */
  isFound: boolean

  /** Whether the view, the zone or the action runs with no user. */
  isPublic: boolean
}

/**
 * The options of `App`.
 */
export type AppOptions = {
  /**
   * The startup data that the client gets one time, before its first render.
   * `App.getManifest` gives it, with the release version of the packages in
   * `backlit`. JSON must carry it.
   */
  manifest?: Manifest
}

/**
 * An integration that runs an `App`, such as the HTTP adapter of a framework.
 * `App.mount` gives the `App` to `attach`, and the adapter then adds its
 * routes or starts to listen.
 *
 * @example
 * ```ts
 * app.mount(adonisjs(router, { middleware }))
 * ```
 */
export interface AdapterContract {
  /**
   * Takes the `App` that runs the calls of the adapter.
   *
   * @param app - The `App` that runs the calls of the adapter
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
