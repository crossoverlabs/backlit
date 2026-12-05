/*
 * @usebacklit/ui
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
 * `new E_MISSING_BACKLIT_PROVIDER()` the way the server-side packages do.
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
