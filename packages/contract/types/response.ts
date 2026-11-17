/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from './tone.ts'
import type { ViewNode } from './view.ts'
import type { ZoneNode } from './zone.ts'
import type { LookupNode } from './lookup.ts'
import type { RedirectTarget } from './targets.ts'

/** An HTTP success status. */
export type HttpSuccessStatusCode = 200 | 201 | 202 | 203 | 206 | 207 | 208 | 226

/** An HTTP status that redirects to one target. */
export type HttpRedirectStatusCode = 301 | 302 | 303 | 307 | 308

/** An HTTP client or server error status. */
export type HttpErrorStatusCode =
  | 400
  | 401
  | 402
  | 403
  | 404
  | 405
  | 406
  | 407
  | 408
  | 409
  | 410
  | 411
  | 412
  | 413
  | 414
  | 415
  | 416
  | 417
  | 418
  | 421
  | 422
  | 423
  | 424
  | 425
  | 426
  | 428
  | 429
  | 431
  | 451
  | 500
  | 501
  | 502
  | 503
  | 504
  | 505
  | 506
  | 507
  | 508
  | 510
  | 511

/** A toast message that a renderer shows for a response. */
export type Notification = {
  tone?: Tone
  title?: string
  text: string
}

/**
 * One error for the input of a person. `path` names the input field that the
 * error belongs to. A renderer shows the message at that field while the field
 * is visible. An error without a path belongs to the complete input.
 */
export type ValidationError = {
  path?: string
  message: string
}

/**
 * Properties that any response kind can include. A renderer shows each
 * notification as a toast message.
 */
export type ResponseBase = {
  notifications?: Notification[]
}

/**
 * A successful response. `kind` says what happened; content is not an outcome.
 * A view, a zone, or a lookup is the node in a success response, and
 * `node.kind` says which content came back ([[0100]]). A success response
 * without a node reports that an operation completed.
 */
export type SuccessResponse = ResponseBase & {
  kind: 'success'
  status: HttpSuccessStatusCode
  node?: ViewNode | ZoneNode | LookupNode
}

/** A redirect to a Backlit view or an external URL. */
export type RedirectResponse = ResponseBase & {
  kind: 'redirect'
  status: HttpRedirectStatusCode
  target: RedirectTarget
}

/**
 * A successful response that requests new view or zone data. `zones` holds
 * zone IDs ([[0208]]), and the client refreshes each zone whose ID is equal to
 * one of them. Without `zones`, the client refreshes the complete view.
 */
export type RefreshResponse = ResponseBase & {
  kind: 'refresh'
  status: HttpSuccessStatusCode
  zones?: string[]
}

/**
 * An expected error. `kind` is the property that identifies the response as an
 * error. A client reads only `kind` to make that decision. The other properties
 * describe the error.
 *
 * - `status` is the standard category of the error.
 * - `code` identifies the error for a program.
 * - `message` is the text of the error for a person. A renderer shows it in a
 *   permanent location where it can, and not as a toast message.
 * - `errors` holds the errors for input fields.
 */
export type ErrorResponse = ResponseBase & {
  kind: 'error'
  status: HttpErrorStatusCode
  code: string
  message: string
  errors?: ValidationError[]
}

/**
 * All protocol response kinds. A server answers each request with one of them.
 * A failure that the application did not handle is an `ErrorResponse` with the
 * status `500` and the code `E_INTERNAL_SERVER_ERROR`, and its `message` does
 * not contain details of the failure.
 *
 * A reply that is not one of these kinds did not come from a Backlit server,
 * and a client reports it as a failed request.
 */
export type Response = SuccessResponse | RedirectResponse | RefreshResponse | ErrorResponse
