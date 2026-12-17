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
