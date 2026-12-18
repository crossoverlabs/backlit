/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RefreshResponse, SuccessResponse } from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }

export const successResponse = {
  backlit: packageJson.version,
  type: 'success',
  status: 200,
} satisfies SuccessResponse

export const refreshResponse = {
  backlit: packageJson.version,
  type: 'refresh',
  status: 200,
} satisfies RefreshResponse
