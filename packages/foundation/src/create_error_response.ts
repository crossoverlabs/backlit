/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ErrorResponse } from '@usebacklit/protocol'

import packageJson from '../package.json' with { type: 'json' }

/**
 * Create a Backlit protocol error response tagged with the package version.
 */
export function createErrorResponse(status: number, message: string): ErrorResponse {
  return { backlit: packageJson.version, type: 'error', status, message }
}
