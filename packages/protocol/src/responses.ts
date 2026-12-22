/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Slot } from './blocks/main.ts'
import type { ViewAddress, ZoneAddress } from './addresses.ts'

/**
 * The call succeeded. Keep the user on the current page.
 *
 * ```json
 * { "backlit": "0.4.0", "type": "success", "status": 200 }
 * { "backlit": "0.4.0", "type": "success", "status": 200, "content": [{ "kind": "note", "title": "Paid" }] }
 * ```
 */
export type SuccessResponse = {
  /** The release version of the Backlit packages. It marks the object as a Backlit response. */
  backlit: string
  type: 'success'
  /** The HTTP status code for this response. */
  status: number
  /** Content returned by a view or zone. Actions omit this property. */
  content?: Slot
}

/**
 * The action succeeded. Refresh the enclosing zone, the listed zone addresses,
 * or reload the view.
 *
 * ```json
 * { "backlit": "0.4.0", "type": "refresh", "status": 200 }
 * { "backlit": "0.4.0", "type": "refresh", "status": 200, "scope": "zone" }
 * { "backlit": "0.4.0", "type": "refresh", "status": 200, "zones": [{ "resource": "invoices", "zone": "totals", "args": ["42"] }] }
 * ```
 */
export type RefreshResponse = {
  /** The release version of the Backlit packages. It marks the object as a Backlit response. */
  backlit: string
  type: 'refresh'
  /** The HTTP status code for this response. */
  status: number
  /** Refresh the enclosing zone. Falls back to the view when triggered outside a zone. */
  scope?: 'zone'
  /** Zone addresses to refresh. If neither `scope` nor `zones` is set, refresh the whole view. */
  zones?: ZoneAddress[]
}

/**
 * Navigate to a Backlit view or URL.
 *
 * ```json
 * { "backlit": "0.4.0", "type": "redirect", "status": 200, "to": { "resource": "invoices", "view": "show" } }
 * { "backlit": "0.4.0", "type": "redirect", "status": 200, "to": { "url": "https://example.com" } }
 * ```
 */
export type RedirectResponse = {
  /** The release version of the Backlit packages. It marks the object as a Backlit response. */
  backlit: string
  type: 'redirect'
  /** The HTTP status code for this response. */
  status: number
  /** The address of a Backlit view, or a URL. */
  to: ViewAddress | { url: string }
}

/**
 * The call failed.
 *
 * ```json
 * { "backlit": "0.4.0", "type": "error", "status": 404, "message": "Invoice not found" }
 * { "backlit": "0.4.0", "type": "error", "status": 422, "fields": { "email": ["The email is not valid"] } }
 * ```
 */
export type ErrorResponse = {
  /** The release version of the Backlit packages. It marks the object as a Backlit response. */
  backlit: string
  type: 'error'
  /** The HTTP status code for this response. */
  status: number
  /**
   * Failure message. If a proxy returns a non-Backlit response such as a 502,
   * the client represents it as an error without a message.
   */
  message?: string
  /** Validation messages grouped by field path for status 422. */
  fields?: Record<string, string[]>
}

/**
 * A handler can return one response or stream several responses. For each
 * response, check `type` for `success`, `refresh`, `redirect` or `error`.
 */
export type BacklitResponse = SuccessResponse | RefreshResponse | RedirectResponse | ErrorResponse
