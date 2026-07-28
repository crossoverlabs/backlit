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
 * Thrown when a request to the backend comes back with a status the client does
 * not handle. A view that does not exist is not this: that comes back as `null`.
 * The arguments fill the message in order — the method, the URL, the status.
 */
export const E_REQUEST_FAILED = createError<[method: string, url: string, status: number]>(
  'Backlit request failed: %s %s responded with %s.',
  'E_REQUEST_FAILED'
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
