/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { CookieJar } from './cookie_jar.ts'
import type { BodyparserAdapter, CookiesAdapter } from '../types.ts'

/**
 * The data of a call that came over HTTP: `ctx.http`. Each HTTP adapter maps
 * the request of its framework to it. In the example, `readJsonOrForm` is the
 * code of the adapter that gives the body as its framework parsed it, for
 * JSON and for form data.
 *
 * ```ts
 * const http = new HttpData({
 *   method: c.req.method,
 *   url: new URL(c.req.url),
 *   headers: c.req.raw.headers,
 *   ip: getConnInfo(c).remote.address,
 *   cookies: { get, set, delete },
 *   bodyparser: { body: () => readJsonOrForm(c) },
 *   raw: c,
 * })
 * ```
 */
export class HttpData {
  /** The method of the request, such as `GET` or `POST`. */
  method: string

  /** The URL of the request. */
  url: URL

  /** The headers of the request. A name of a header ignores case. */
  headers: Headers

  /** The IP address of the client. The framework gives it, because it knows the trusted proxies. */
  ip: string | undefined

  /** The cookies of the request. The framework signs them. */
  cookies: CookieJar

  /**
   * The request object of the framework, as an escape hatch for advanced use.
   * Each adapter gives a function that types it as its own object.
   */
  raw: unknown

  #bodyparser: BodyparserAdapter

  /**
   * The first read of the body. Each later call of `body()` gives the same
   * promise.
   */
  #body: Promise<unknown> | undefined

  constructor(values: {
    method: string
    url: URL
    headers: Headers
    ip: string | undefined
    cookies: CookiesAdapter
    bodyparser: BodyparserAdapter
    raw: unknown
  }) {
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
   */
  body(): Promise<unknown> {
    this.#body ??= this.#bodyparser.body()
    return this.#body
  }
}
