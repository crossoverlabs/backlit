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

/** Text for a renderer to show after a response. */
export type Notification = {
  tone?: Tone
  title?: string
  text: string
}

/** One user or field error. */
export type ValidationError = {
  path?: string
  message: string
}

/** Properties that any response kind can include. */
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

/** An expected error with a standard status and application code. */
export type ErrorResponse = ResponseBase & {
  kind: 'error'
  status: HttpErrorStatusCode
  code: string
  errors?: ValidationError[]
}

/** All protocol response kinds. */
export type Response = SuccessResponse | RedirectResponse | RefreshResponse | ErrorResponse
