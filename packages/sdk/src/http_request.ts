/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { CookieJar, HttpRequestOptions } from './types.ts'

/**
 * The transport request a host adapter builds from values its framework
 * already parsed ([[0101]], [[0109]]). Every accessor is lazy and reads once:
 * the first call runs the host's thunk, and later calls return the same
 * result.
 *
 * The class supports declaration merging, the same as `RequestContext`: an
 * adapter that adds a property must set the runtime value and declare its
 * type on this class.
 */
export class HttpRequest {
  /** The host-supplied accessors, each run at most once. */
  #options: HttpRequestOptions

  #query?: Record<string, string | string[]>
  #headers?: Record<string, string>
  #json?: Promise<unknown>
  #formdata?: Promise<FormData>

  /**
   * The cookies of this request ([[0203]]). The host adapter supplies the
   * jar, and the host decides if a cookie is signed, encrypted, or plain.
   */
  readonly cookies: CookieJar

  constructor(options: HttpRequestOptions) {
    this.#options = options
    this.cookies = options.cookies
  }

  /** The parsed query string values. */
  query(): Record<string, string | string[]> {
    return (this.#query ??= this.#options.query())
  }

  /** The request headers. */
  headers(): Record<string, string> {
    return (this.#headers ??= this.#options.headers())
  }

  /** The parsed JSON body. The promise is shared, so the body reads once. */
  json(): Promise<unknown> {
    return (this.#json ??= this.#options.json())
  }

  /** The parsed form data body. The promise is shared, so the body reads once. */
  formdata(): Promise<FormData> {
    return (this.#formdata ??= this.#options.formdata())
  }
}
