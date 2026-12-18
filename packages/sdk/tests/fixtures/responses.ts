/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SuccessResponse } from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }

export const successResponse = {
  backlit: packageJson.version,
  type: 'success',
  status: 200,
} satisfies SuccessResponse
