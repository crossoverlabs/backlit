/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { Exception } from '@poppinss/exception'
import type { ErrorResponse } from '@usebacklit/protocol'

import type { Context } from './context.ts'
import { responseBuilder } from './response_builder/main.ts'
import type { SelfHandledException } from './types.ts'

/**
 * Base class for self-handled HTTP/protocol errors. Thrown by `ctx.fail()` or
 * subclassed by applications to convert domain failures directly into Backlit
 * `ErrorResponse` envelopes inside `HttpKernel`.
 *
 * @example
 * ```ts
 * throw new HttpException('The invoice is already paid', { status: 409 })
 * ```
 */
// beacon-allow server/errors.md: "Make each branded error with `createError<[labelled tuple]>(message, code)` from `@poppinss/exception`" — self-handled Backlit exceptions need `handle(error, ctx)` and optional `report(error, ctx)` methods on the exception hierarchy (matching AdonisJS self-handled exceptions), which `createError` cannot attach.
export class HttpException extends Exception implements SelfHandledException {
  /**
   * Default HTTP status code when not supplied in options.
   */
  static override status = 400

  /**
   * Default machine-readable error code.
   */
  static override code = 'E_HTTP_EXCEPTION'

  /**
   * Check whether an unknown thrown value implements the self-handled
   * exception contract (`handle(error, ctx)`).
   *
   * @param error - Unknown value caught at a request error boundary
   *
   * @example
   * ```ts
   * if (HttpException.isSelfHandled(error)) {
   *   const response = await error.handle(error, ctx)
   * }
   * ```
   */
  static isSelfHandled(error: unknown): error is SelfHandledException {
    const isObject = typeof error === 'object' && error !== null
    if (!isObject) {
      return false
    }

    return 'handle' in error && typeof error.handle === 'function'
  }

  /**
   * Convert this exception into a protocol `ErrorResponse` carrying its HTTP
   * status and message.
   *
   * @param error - The thrown exception instance
   * @param _ctx - The request context for the failed call
   *
   * @example
   * ```ts
   * const response = error.handle(error, ctx)
   * ```
   */
  handle(error: this, _ctx: Context): ErrorResponse {
    return responseBuilder.error(error.message, error.status)
  }
}

/**
 * Thrown by `HandlerExecutor` when an unauthenticated request invokes a
 * private view, zone, or action. Converts into a 401 `ErrorResponse`.
 *
 * @example
 * ```ts
 * throw new UnauthorizedException('Sign in to see this view')
 * ```
 */
export class UnauthorizedException extends HttpException {
  /**
   * HTTP 401 status code for unauthenticated requests.
   */
  static override status = 401

  /**
   * Machine-readable error code for unauthenticated requests.
   */
  static override code = 'E_UNAUTHORIZED'
}

/**
 * Thrown by `ctx.notFound()` when a requested resource or record does not
 * exist. Converts into a 404 `ErrorResponse`.
 *
 * @example
 * ```ts
 * throw new NotFoundException('Invoice not found')
 * ```
 */
export class NotFoundException extends HttpException {
  /**
   * HTTP 404 status code for missing resources.
   */
  static override status = 404

  /**
   * Machine-readable error code for missing resources.
   */
  static override code = 'E_NOT_FOUND'

  /**
   * Default message when none is passed to the constructor.
   */
  static override message = 'Not found'
}

/**
 * Thrown when action input fails validation or a handler calls
 * `ctx.validationError()`. Converts into a 422 `ErrorResponse` carrying field
 * messages grouped by field path.
 *
 * @example
 * ```ts
 * throw new ValidationException({ email: ['The email is not valid'] })
 * ```
 */
export class ValidationException extends HttpException {
  /**
   * HTTP 422 status code for validation failures.
   */
  static override status = 422

  /**
   * Machine-readable error code for validation failures.
   */
  static override code = 'E_VALIDATION_FAILURE'

  /**
   * Validation messages grouped by field path.
   */
  readonly fields: Record<string, string[]>

  /**
   * @param fields - Validation messages grouped by field path
   * @param message - Human-readable summary message
   *
   * @example
   * ```ts
   * const error = new ValidationException({ note: ['Write at least 3 characters'] })
   * ```
   */
  constructor(fields: Record<string, string[]>, message: string = 'Validation failed') {
    super(message)
    this.fields = fields
  }

  /**
   * Convert this exception into a 422 `ErrorResponse` with its `fields` map.
   *
   * @param error - The thrown validation exception instance
   * @param _ctx - The request context for the failed call
   *
   * @example
   * ```ts
   * const response = error.handle(error, ctx)
   * ```
   */
  override handle(error: this, _ctx: Context): ErrorResponse {
    return responseBuilder.validationError(error.fields, error.message)
  }
}
