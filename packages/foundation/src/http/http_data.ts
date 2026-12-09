/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { CookieJar } from './cookie_jar.ts'
import { E_BODY_ALREADY_READ } from '../errors.ts'
import type { BodyparserAdapter, CookiesAdapter } from '../types.ts'

/**
 * The data of a call that came over HTTP: `ctx.http`. Each HTTP adapter maps
 * the request of its framework to it.
 *
 * ```ts
 * const http = new HttpData({
 *   method: c.req.method,
 *   url: new URL(c.req.url),
 *   headers: c.req.raw.headers,
 *   ip: getConnInfo(c).remote.address,
 *   cookies: { get, set, delete },
 *   bodyparser: { json: () => c.req.json(), formdata: () => c.req.formData() },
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
   * The first read of the body, and its form. Each later read in the same
   * form gives the same value.
   */
  #body:
    | { form: 'JSON'; value: Promise<unknown> }
    | { form: 'form data'; value: Promise<FormData> }
    | undefined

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
   * Reads the body as JSON, as the framework parsed it. It reads the body
   * only when called, and once. It throws `E_BODY_ALREADY_READ` after
   * `formdata()`.
   */
  async json(): Promise<unknown> {
    if (this.#body === undefined) {
      this.#body = { form: 'JSON', value: this.#bodyparser.json() }
    }
    if (this.#body.form !== 'JSON') {
      throw new E_BODY_ALREADY_READ([this.#body.form])
    }
    return this.#body.value
  }

  /**
   * Reads the body as form data, as the framework parsed it. It reads the
   * body only when called, and once. It throws `E_BODY_ALREADY_READ` after
   * `json()`.
   */
  async formdata(): Promise<FormData> {
    if (this.#body === undefined) {
      this.#body = { form: 'form data', value: this.#bodyparser.formdata() }
    }
    if (this.#body.form !== 'form data') {
      throw new E_BODY_ALREADY_READ([this.#body.form])
    }
    return this.#body.value
  }
}
