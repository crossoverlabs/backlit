/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The base of every error this package throws. It runs in the browser, so it
 * is a plain `Error` with a code, and not a `@poppinss/exception` error,
 * which formats its message with `node:util`. The code is what a host matches
 * on, and each error is exported under its code as well, so a call site reads
 * `new E_MISSING_DEFECTS_PROVIDER()` the way the server-side packages do.
 */
class BacklitError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = code
    this.code = code
  }
}

/**
 * Thrown when `useDefect` runs outside a `DefectsProvider`. This is always a
 * mistake in how the app is put together, so it throws rather than degrading.
 */
class MissingDefectsProviderError extends BacklitError {
  constructor() {
    super('E_MISSING_DEFECTS_PROVIDER', 'No defects reporter. Wrap the tree in <DefectsProvider>.')
  }
}

export const E_MISSING_DEFECTS_PROVIDER = MissingDefectsProviderError

/**
 * Thrown when a hook of the data, such as `useView`, runs outside a
 * `DataProvider`. This is always a mistake in how the app is put together,
 * so it throws rather than degrading.
 */
class MissingDataProviderError extends BacklitError {
  constructor() {
    super('E_MISSING_DATA_PROVIDER', 'No data provider. Wrap the tree in <DataProvider>.')
  }
}

export const E_MISSING_DATA_PROVIDER = MissingDataProviderError

/**
 * Thrown inside the request of the manifest, a view or a zone when the call
 * fails: the server gives an `error` response, or a response that is not a
 * Backlit response (decision 0049). The hook of the request gives `status`
 * and `responseMessage` as its `error`.
 */
class CallFailedError extends BacklitError {
  /** The HTTP status of the failed call. */
  readonly status: number
  /** The `message` of the `error` response. A response that is not a Backlit response has none. */
  readonly responseMessage: string | undefined

  constructor(status: number, responseMessage?: string) {
    super('E_CALL_FAILED', `The call failed with the status ${status}`)
    this.status = status
    this.responseMessage = responseMessage
  }
}

export const E_CALL_FAILED = CallFailedError
