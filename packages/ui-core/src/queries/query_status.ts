/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { E_CALL_FAILED } from '../errors.ts'
import type { RequestError, RequestState } from '../types.ts'

/** What `QueryStatus` reads from a TanStack Query result. */
type QuerySnapshot = {
  data: unknown
  error: Error | null
  isError: boolean
  isFetching: boolean
}

/**
 * Translates a TanStack Query snapshot into the `state` and `error` returned
 * by `useManifest`, `useView`, and `useZone`.
 */
export class QueryStatus {
  readonly #query: QuerySnapshot

  constructor(query: QuerySnapshot) {
    this.#query = query
  }

  /**
   * `loading` while there is no content, `refreshing` while a request runs
   * with the old content, `error` when the last request failed, and `ready`
   * when the content came.
   */
  state(): RequestState {
    const hasContent = this.#query.data !== undefined
    if (this.#query.isFetching) {
      return hasContent ? 'refreshing' : 'loading'
    }
    if (this.#query.isError) {
      return 'error'
    }
    return hasContent ? 'ready' : 'loading'
  }

  /**
   * Why the last request failed, or `null`. A failed call gives its status,
   * and the message of its `error` response when it has one. Any other
   * failure, such as a network failure, gives the status `0` and no message.
   */
  error(): RequestError | null {
    const error = this.#query.error
    if (error === null) {
      return null
    }
    if (!(error instanceof E_CALL_FAILED)) {
      return { status: 0 }
    }
    return error.responseMessage === undefined
      ? { status: error.status }
      : { status: error.status, message: error.responseMessage }
  }
}
