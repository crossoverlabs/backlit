/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'

import { CookieJar } from './cookie_jar.ts'
import type { BodyparserContract, CookiesContract } from '../types.ts'

/**
 * HTTP adapters expose request data through `ctx.http`. In this example,
 * `ctx` is the AdonisJS HTTP context and `toHeaders` copies its headers into
 * a standard `Headers` instance. AdonisJS parses the body before the route
 * runs, so the adapter returns `request.body()` directly.
 *
 * @example
 * ```ts
 * const { request } = ctx
 * const http = new HttpData({
 *   method: request.method(),
 *   url: new URL(request.completeUrl(true)),
 *   headers: toHeaders(request.headers()),
 *   ip: request.ip(),
 *   cookies: { get, set, delete: remove },
 *   bodyparser: { body: async () => request.body() },
 *   raw: ctx,
 * })
 * ```
 *
 * Use `HttpData.macro` to add a method and `HttpData.getter` to add a getter.
 * Declare their types with `declare module`. A singleton getter computes its
 * value once per request.
 *
 * ```ts
 * import { HttpData } from '@usebacklit/sdk'
 *
 * declare module '@usebacklit/sdk' {
 *   interface HttpData {
 *     accepts(type: string): boolean
 *     requestId: string
 *   }
 * }
 *
 * HttpData.macro('accepts', function (this: HttpData, type: string) {
 *   return this.headers.get('accept')?.includes(type) ?? false
 * })
 *
 * HttpData.getter(
 *   'requestId',
 *   function (this: HttpData) {
 *     return this.headers.get('x-request-id') ?? crypto.randomUUID()
 *   },
 *   true
 * )
 * ```
 */
export class HttpData extends Macroable {
  /**
   * The method of the request, such as `GET` or `POST`.
   *
   * @example
   * ```ts
   * const isPost = ctx.http.method === 'POST'
   * ```
   */
  method: string

  /**
   * The URL of the request.
   *
   * @example
   * ```ts
   * const page = ctx.http.url.searchParams.get('page')
   * ```
   */
  url: URL

  /**
   * Request headers. Header names are case-insensitive.
   *
   * @example
   * ```ts
   * const language = ctx.http.headers.get('accept-language')
   * ```
   */
  headers: Headers

  /**
   * The framework determines the client IP address using its trusted proxy settings.
   *
   * @example
   * ```ts
   * const ip = ctx.http.ip ?? 'unknown'
   * ```
   */
  ip: string | undefined

  /**
   * Request cookies. The framework handles signing.
   *
   * @example
   * ```ts
   * const theme = ctx.http.cookies.get('theme')
   * ```
   */
  cookies: CookieJar

  /**
   * The original framework request or context. Use the adapter’s helper to
   * access it with the correct type.
   *
   * @example
   * ```ts
   * const request = adonisContext(ctx)?.request
   * ```
   */
  raw: unknown

  /**
   * Adapter that reads the parsed request body.
   */
  #bodyparser: BodyparserContract

  /**
   * Cache the promise so concurrent callers share a single read.
   */
  #bodyPromise: Promise<unknown> | undefined

  /**
   * @param values - Request data supplied by the HTTP adapter
   *
   * @example
   * ```ts
   * const http = new HttpData({
   *   method: 'GET',
   *   url: new URL('https://example.com/backlit/views/invoices/index'),
   *   headers: new Headers(),
   *   ip: '203.0.113.7',
   *   cookies: { get, set, delete: remove },
   *   bodyparser: { body: async () => ({}) },
   *   raw: request,
   * })
   * ```
   */
  constructor(values: {
    method: string
    url: URL
    headers: Headers
    ip: string | undefined
    cookies: CookiesContract
    bodyparser: BodyparserContract
    raw: unknown
  }) {
    super()
    this.method = values.method
    this.url = values.url
    this.headers = values.headers
    this.ip = values.ip
    this.cookies = new CookieJar(values.cookies)
    this.raw = values.raw
    this.#bodyparser = values.bodyparser
  }

  /**
   * Ask the framework for the parsed body on the first call and reuse that
   * promise on later calls. The result is `unknown` until you validate it.
   *
   * Invalid JSON rejects with a `SyntaxError`. Invalid form data rejects with
   * a `TypeError`, following the Fetch API.
   *
   * @example
   * ```ts
   * const input = await ctx.http.body()
   * ```
   */
  body(): Promise<unknown> {
    this.#bodyPromise ??= this.#bodyparser.body()
    return this.#bodyPromise
  }
}
