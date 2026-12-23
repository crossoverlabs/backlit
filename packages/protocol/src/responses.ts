/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Slot, ZoneNode } from './blocks/main.ts'
import type { ViewAddress, ZoneAddress } from './addresses.ts'

/**
 * The view rendered successfully. Carries the view’s serialized block and embed
 * nodes.
 *
 * ```json
 * { "backlit": "0.4.0", "type": "success", "status": 200, "content": [{ "kind": "callout", "title": "Paid" }] }
 * ```
 */
export type ViewSuccessResponse = {
  /** The release version of the Backlit packages. It marks the object as a Backlit response. */
  backlit: string
  type: 'success'
  /** The HTTP status code for this response. */
  status: number
  /** Serialized block and embed nodes returned by the view. */
  content: Slot
}

/**
 * The zone rendered successfully. Carries the single rendered `ZoneNode`.
 *
 * ```json
 * {
 *   "backlit": "0.4.0",
 *   "type": "success",
 *   "status": 200,
 *   "content": [{ "kind": "zone", "address": { "resource": "invoices", "zone": "totals" }, "slots": { "content": [] } }]
 * }
 * ```
 */
export type ZoneSuccessResponse = {
  /** The release version of the Backlit packages. It marks the object as a Backlit response. */
  backlit: string
  type: 'success'
  /** The HTTP status code for this response. */
  status: number
  /** Single rendered `ZoneNode` carrying the zone’s address and content slot. */
  content: [ZoneNode]
}

/**
 * The action succeeded without navigating or refreshing. Carries no content.
 *
 * ```json
 * { "backlit": "0.4.0", "type": "success", "status": 200 }
 * ```
 */
export type ActionSuccessResponse = {
  /** The release version of the Backlit packages. It marks the object as a Backlit response. */
  backlit: string
  type: 'success'
  /** The HTTP status code for this response. */
  status: number
  /** Actions never return content nodes. */
  content?: never
}

/**
 * The call succeeded. Keep the user on the current page.
 */
export type SuccessResponse = ViewSuccessResponse | ZoneSuccessResponse | ActionSuccessResponse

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
 * Responses a view can produce: rendered blocks, a redirect, or an error.
 */
export type ViewResponse = ViewSuccessResponse | RedirectResponse | ErrorResponse

/**
 * Responses a zone can produce: a rendered `ZoneNode` or an error.
 */
export type ZoneResponse = ZoneSuccessResponse | ErrorResponse

/**
 * Responses an action can produce: empty success, a refresh, a redirect, or an
 * error.
 */
export type ActionResponse =
  | ActionSuccessResponse
  | RefreshResponse
  | RedirectResponse
  | ErrorResponse

/**
 * A handler can return one response or stream several responses. For each
 * response, check `type` for `success`, `refresh`, `redirect` or `error`.
 */
export type BacklitResponse = ViewResponse | ZoneResponse | ActionResponse
