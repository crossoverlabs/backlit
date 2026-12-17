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
 * The data of a call that came over HTTP: `ctx.http`. Each HTTP adapter maps
 * the request of its framework to it. In the example, `ctx` is the
 * `HttpContext` of AdonisJS, and `toHeaders` is the code of the adapter that
 * copies the headers of AdonisJS to a standard `Headers`. The body parser of
 * AdonisJS reads the body before the route runs, so `body` gives
 * `request.body()` as it is.
 *
 * @example
 * ```ts
 * const { request } = ctx
 * const http = new HttpData({
 *   method: request.method(),
 *   url: new URL(request.completeUrl(true)),
 *   headers: toHeaders(request.headers()),
 *   ip: request.ip(),
 *   cookies: { get, set, delete },
 *   bodyparser: { body: async () => request.body() },
 *   raw: ctx,
 * })
 * ```
 *
 * A package or an app adds a method with `HttpData.macro`, and a getter with
 * `HttpData.getter`. It types each one with `declare module`. A singleton
 * getter computes its value one time for each call:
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
   * The headers of the request. A name of a header ignores case.
   *
   * @example
   * ```ts
   * const language = ctx.http.headers.get('accept-language')
   * ```
   */
  headers: Headers

  /**
   * The IP address of the client. The framework gives it, because it knows
   * the trusted proxies.
   *
   * @example
   * ```ts
   * const ip = ctx.http.ip ?? 'unknown'
   * ```
   */
  ip: string | undefined

  /**
   * The cookies of the request. The framework signs them.
   *
   * @example
   * ```ts
   * const theme = ctx.http.cookies.get('theme')
   * ```
   */
  cookies: CookieJar

  /**
   * The request object of the framework, as an escape hatch for advanced use.
   * Each adapter gives a function that types it as its own object.
   *
   * @example
   * ```ts
   * const honoCtx = honoContext(ctx)
   * ```
   */
  raw: unknown

  /**
   * Reads the body of the framework
   */
  #bodyparser: BodyparserContract

  /**
   * The first read of the body. Each later call of `body()` gives the same
   * promise.
   */
  #body: Promise<unknown> | undefined

  /**
   * @param values - The request of the framework, as the adapter maps it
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
   * Reads the body as the framework parsed it, for JSON and for form data. It
   * reads the body only when called, and gives the same promise on each call.
   * Its type is `unknown`: Backlit does not check the shape of the body.
   *
   * As the Fetch API does, it rejects with a `SyntaxError` when the body is
   * not valid JSON, and with a `TypeError` when the body is not valid form
   * data.
   *
   * @example
   * ```ts
   * const input = await ctx.http.body()
   * ```
   */
  body(): Promise<unknown> {
    this.#body ??= this.#bodyparser.body()
    return this.#body
  }
}
