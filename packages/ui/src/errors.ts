/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { createError } from '@poppinss/exception'

/**
 * Thrown when a request does not produce a protocol response ([[0107]]): the
 * network failed, or the body is not JSON with a valid response kind — a
 * proxy's HTML page, a host crash without a body. A missing address is not
 * this: it comes back as an error response. The arguments fill the message in
 * order — the method, the URL, what went wrong.
 */
export const E_REQUEST_FAILED = createError<[method: string, url: string, reason: string]>(
  'Backlit request failed: %s %s (%s).',
  'E_REQUEST_FAILED'
)

/**
 * Thrown when a success response to a view or a zone request carries no node
 * ([[0100]]). The protocol says a view request answers with a view node and a
 * zone request with a zone node, and the client's types say the same, so a
 * response without one is a server that broke the protocol. It fails at the
 * request, which is the one place the promise can still be checked. The
 * argument says what was asked for.
 */
export const E_MISSING_NODE = createError<[asked: string]>(
  'The %s response carried no node.',
  'E_MISSING_NODE'
)

/**
 * Thrown when a hook or component that needs the Backlit context renders
 * outside a provider. This is always a mistake in how the app is put together,
 * so it throws rather than degrading.
 */
export const E_MISSING_BACKLIT_PROVIDER = createError(
  'No Backlit context. Wrap the tree in <BacklitApp> or <BacklitProvider>.',
  'E_MISSING_BACKLIT_PROVIDER'
)

/**
 * Thrown when `useFormValues` renders outside a form ([[0171]]). The hook is
 * for a markdown preview, and Backlit renders the preview inside the form
 * only, so a call outside one is a component in the wrong place.
 */
export const E_MISSING_FORM = createError(
  'No form. useFormValues reads the form a markdown preview renders inside.',
  'E_MISSING_FORM'
)
