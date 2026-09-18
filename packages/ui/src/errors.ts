/*
 * @backlit/ui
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
 * `new E_REQUEST_FAILED(...)` the way the server-side packages do.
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
 * Thrown when a request does not produce a protocol response ([[0107]]): the
 * network failed, or the body is not JSON with a valid response kind — a
 * proxy's HTML page, a host crash without a body. A missing address is not
 * this: it comes back as an error response. The arguments fill the message in
 * order — the method, the URL, what went wrong.
 */
class RequestFailedError extends BacklitError {
  constructor([method, url, reason]: [method: string, url: string, reason: string]) {
    super('E_REQUEST_FAILED', `Backlit request failed: ${method} ${url} (${reason}).`)
  }
}

/**
 * Thrown when a success response to a view or a zone request carries no node
 * ([[0100]]). The protocol says a view request answers with a view node and a
 * zone request with a zone node, and the client's types say the same, so a
 * response without one is a server that broke the protocol. It fails at the
 * request, which is the one place the promise can still be checked. The
 * argument says what was asked for.
 */
class MissingNodeError extends BacklitError {
  constructor([asked]: [asked: string]) {
    super('E_MISSING_NODE', `The ${asked} response carried no node.`)
  }
}

/**
 * Thrown when a hook or component that needs the Backlit context renders
 * outside a provider. This is always a mistake in how the app is put together,
 * so it throws rather than degrading.
 */
class MissingBacklitProviderError extends BacklitError {
  constructor() {
    super(
      'E_MISSING_BACKLIT_PROVIDER',
      'No Backlit context. Wrap the tree in <BacklitApp> or <BacklitProvider>.'
    )
  }
}

/**
 * Thrown when `useFormValues` renders outside a form ([[0171]]). The hook is
 * for a markdown preview, and Backlit renders the preview inside the form
 * only, so a call outside one is a component in the wrong place.
 */
class MissingFormError extends BacklitError {
  constructor() {
    super(
      'E_MISSING_FORM',
      'No form. useFormValues reads the form a markdown preview renders inside.'
    )
  }
}

export const E_REQUEST_FAILED = RequestFailedError
export const E_MISSING_NODE = MissingNodeError
export const E_MISSING_BACKLIT_PROVIDER = MissingBacklitProviderError
export const E_MISSING_FORM = MissingFormError
