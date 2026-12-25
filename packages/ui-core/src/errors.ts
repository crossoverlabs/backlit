/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Browser errors extend `Error` because `@poppinss/exception` depends on Node’s
 * `util` module. Callers can check the error code or import the class by that
 * code, as in `new E_MISSING_DEFECTS_PROVIDER()`.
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
 * Thrown when `useReportDefect` runs outside a `DefectsProvider`. This is always a
 * mistake in how the app is put together, so it throws rather than degrading.
 */
class MissingDefectsProviderError extends BacklitError {
  constructor() {
    super('E_MISSING_DEFECTS_PROVIDER', 'No defect reporter. Wrap the tree in <DefectsProvider>.')
  }
}

export const E_MISSING_DEFECTS_PROVIDER = MissingDefectsProviderError

/**
 * Thrown when a data hook, such as `useView`, runs outside a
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
 * Thrown when `useRouter` or `useNavigationBlocker` runs outside a
 * `RouterProvider`. This is always a mistake in how the app is put together,
 * so it throws rather than degrading.
 */
class MissingRouterProviderError extends BacklitError {
  constructor() {
    super('E_MISSING_ROUTER_PROVIDER', 'No router adapter. Wrap the tree in <RouterProvider>.')
  }
}

export const E_MISSING_ROUTER_PROVIDER = MissingRouterProviderError

/**
 * Thrown when `useUrlState` or a state-aware data hook runs outside a
 * `UrlStateProvider`. This is always a mistake in how the app is put together,
 * so it throws rather than degrading.
 */
class MissingUrlStateProviderError extends BacklitError {
  constructor() {
    super(
      'E_MISSING_URL_STATE_PROVIDER',
      'No URL state provider. Wrap the tree in <UrlStateProvider>.'
    )
  }
}

export const E_MISSING_URL_STATE_PROVIDER = MissingUrlStateProviderError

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
