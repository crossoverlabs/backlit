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
import { Context, isStream } from '../../src/main.ts'
import type { CallResult, ErrorHandler } from '../../src/types.ts'

/**
 * The release version of the packages, which each Backlit response carries.
 */
export const VERSION = packageJson.version

/**
 * The context of a call over the Backlit protocol, with no user and no
 * transport. A test gives the values that it needs.
 */
export function makeContext(
  values: Partial<ConstructorParameters<typeof Context>[0]> = {}
): Context {
  return new Context({
    protocol: 'backlit',
    kind: 'view',
    resource: 'invoices',
    name: 'index',
    isPublic: false,
    ...values,
  })
}

/**
 * An error handler that turns each error into an `error` response with
 * status `500`, as the HTTP integration does.
 */
export const toServerError: ErrorHandler = async () => error(500, 'Server error')

/**
 * The manifest of an app with a title, a home view and one entry in the
 * navigation.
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
 * A stream that yields each response in its order, as a view or an action
 * that streams does.
 */
export async function* streamOf(...responses: BacklitResponse[]): AsyncIterable<BacklitResponse> {
  for (const response of responses) {
    yield response
  }
}

/**
 * Reads a call result to its end. One response gives a list of one.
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
