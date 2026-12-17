/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Slot } from './blocks.ts'
import type { ViewTargetAddress } from './targets.ts'

/**
 * The call worked. The person stays where they are.
 *
 * ```json
 * { "backlit": "0.3.0", "type": "success", "status": 200 }
 * { "backlit": "0.3.0", "type": "success", "status": 200, "content": [{ "kind": "note", "title": "Paid" }] }
 * ```
 */
export type SuccessResponse = {
  /** The release version of the Backlit packages. It marks the object as a Backlit response. */
  backlit: string
  type: 'success'
  /** The HTTP status of the call. */
  status: number
  /** The content of a view or a zone. An action gives none. */
  content?: Slot
}

/**
 * The action worked. The client reloads the page, or only the zones that
 * `zones` names.
 *
 * ```json
 * { "backlit": "0.3.0", "type": "refresh", "status": 200 }
 * { "backlit": "0.3.0", "type": "refresh", "status": 200, "zones": ["invoices.totals:42"] }
 * ```
 */
export type RefreshResponse = {
  /** The release version of the Backlit packages. It marks the object as a Backlit response. */
  backlit: string
  type: 'refresh'
  /** The HTTP status of the call. */
  status: number
  /** The IDs of the zones to refresh. With none, the client refreshes the view. */
  zones?: string[]
}

/**
 * The client goes to a Backlit view or to a URL.
 *
 * ```json
 * { "backlit": "0.3.0", "type": "redirect", "status": 200, "to": { "resource": "invoices", "view": "show" } }
 * { "backlit": "0.3.0", "type": "redirect", "status": 200, "to": { "url": "https://example.com" } }
 * ```
 */
export type RedirectResponse = {
  /** The release version of the Backlit packages. It marks the object as a Backlit response. */
  backlit: string
  type: 'redirect'
  /** The HTTP status of the call. */
  status: number
  /** The address of a Backlit view, or a URL. */
  to: ViewTargetAddress | { url: string }
}

/**
 * The call failed.
 *
 * ```json
 * { "backlit": "0.3.0", "type": "error", "status": 404, "message": "Invoice not found" }
 * { "backlit": "0.3.0", "type": "error", "status": 422, "fields": { "email": ["The email is not valid"] } }
 * ```
 */
export type ErrorResponse = {
  /** The release version of the Backlit packages. It marks the object as a Backlit response. */
  backlit: string
  type: 'error'
  /** The HTTP status of the call. */
  status: number
  /**
   * The message of the failure. A response that is not a Backlit response,
   * such as a `502` of a proxy, becomes an `error` with no message.
   */
  message?: string
  /** With status `422`, the messages of each field of the input. */
  fields?: Record<string, string[]>
}

/**
 * One JSON object that a call gives. A call gives one Backlit response, or
 * a stream of them. `type` tells the members apart.
 */
export type BacklitResponse = SuccessResponse | RefreshResponse | RedirectResponse | ErrorResponse
