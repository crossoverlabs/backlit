/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Browser errors extend `Error` because `@poppinss/exception` depends on Node’s
 * `util` module. Callers can check the error code or import the class by that
 * code, as in `new E_MISSING_BACKLIT_PROVIDER()`.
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
 * Thrown when a component that reads the Backlit context renders outside a
 * provider. This is always a mistake in how the app is put together, so it
 * throws rather than degrading.
 */
class MissingBacklitProviderError extends BacklitError {
  constructor() {
    super('E_MISSING_BACKLIT_PROVIDER', 'No Backlit context. Wrap the tree in <BacklitProvider>.')
  }
}

export const E_MISSING_BACKLIT_PROVIDER = MissingBacklitProviderError
