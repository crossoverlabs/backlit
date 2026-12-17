/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  BacklitResponse,
  ErrorResponse,
  Manifest,
  RefreshResponse,
  SuccessResponse,
} from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }
import { isStream } from '../../src/main.ts'
import type { CallResult, ErrorHandler } from '../../src/types.ts'

/**
 * Package version included in every Backlit response.
 */
export const VERSION = packageJson.version

/**
 * Return a 500 response for any error, as the HTTP kernel does.
 */
export const toServerError: ErrorHandler = async () => error(500, 'Server error')

/**
 * Use the invoices list as the home view and the only navigation link.
 */
export function makeManifest(): Manifest {
  return {
    backlit: VERSION,
    title: 'Acme',
    home: { resource: 'invoices', view: 'index' },
    navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
  }
}

/** A `success` response with status `200`. */
export function success(): SuccessResponse {
  return { backlit: VERSION, type: 'success', status: 200 }
}

/** A `refresh` response with status `200`. */
export function refresh(): RefreshResponse {
  return { backlit: VERSION, type: 'refresh', status: 200 }
}

/** An `error` response. */
export function error(status: number, message: string): ErrorResponse {
  return { backlit: VERSION, type: 'error', status, message }
}

/**
 * Stream the supplied responses in order.
 */
export async function* streamOf(...responses: BacklitResponse[]): AsyncIterable<BacklitResponse> {
  for (const response of responses) {
    yield response
  }
}

/**
 * Collect all responses in an array, even for a single response.
 */
export async function readAll(result: CallResult): Promise<BacklitResponse[]> {
  if (!isStream(result)) {
    return [result]
  }
  const responses: BacklitResponse[] = []
  for await (const response of result) {
    responses.push(response)
  }
  return responses
}
