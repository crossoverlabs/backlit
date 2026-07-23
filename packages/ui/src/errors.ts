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
 * Thrown when a request to the Backlit host fails with a non-2xx the client does
 * not otherwise handle. A missing view is not this — that is a not-found the
 * client reports as `null`. Args fill the message: the method, the URL, then the
 * status.
 */
export const E_REQUEST_FAILED = createError<[method: string, url: string, status: number]>(
  'Backlit request failed: %s %s responded with %s.',
  'E_REQUEST_FAILED'
)

/**
 * Thrown when a Backlit consumer — a data hook, a block, the node dispatcher —
 * runs with no context, because the tree was not wrapped in a provider. An
 * authoring mistake, so it fails loud.
 */
export const E_MISSING_BACKLIT_PROVIDER = createError(
  'No Backlit context. Wrap the tree in <BacklitApp> or <BacklitProvider>.',
  'E_MISSING_BACKLIT_PROVIDER'
)
