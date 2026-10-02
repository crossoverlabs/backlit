/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  Tone,
  ResponseBase,
  Notification,
  ErrorResponse,
  RefreshResponse,
  ValidationError,
  RedirectResponse,
  HttpErrorStatusCode,
} from '@backlit/contract'

import { TO_RESPONSE } from './symbols.ts'
import type { Respondable, ValidActionResponse } from './types.ts'

/** Collects the notifications every response kind can carry. */
abstract class BaseResponseBuilder {
  #notifications: Notification[] = []

  /** Shared response properties, if they have values. */
  protected get responseBase(): ResponseBase {
    return this.#notifications.length > 0 ? { notifications: this.#notifications } : {}
  }

  /** Adds one notification. */
  notify(notification: string | { text: string; title?: string; tone?: Tone }): this {
    this.#notifications.push(
      typeof notification === 'string' ? { text: notification } : notification
    )

    return this
  }
}

/** Builds a successful response. */
export class SuccessResponseBuilder
  extends BaseResponseBuilder
  implements Respondable<ValidActionResponse>
{
  [TO_RESPONSE](): ValidActionResponse {
    return { kind: 'success', status: 200, ...this.responseBase }
  }
}

/** Builds a redirect to a Backlit view. */
export class RedirectResponseBuilder
  extends BaseResponseBuilder
  implements Respondable<RedirectResponse>
{
  #resource: string
  #view: string
  #args: string[] | undefined

  constructor(resource: string, view: string, args?: readonly (string | number)[]) {
    super()
    this.#resource = resource
    this.#view = view
    this.#args = args === undefined ? undefined : args.map(String)
  }

  [TO_RESPONSE](): RedirectResponse {
    return {
      kind: 'redirect',
      status: 302,
      target: {
        kind: 'view',
        resource: this.#resource,
        view: this.#view,
        ...(this.#args !== undefined && this.#args.length > 0 && { args: this.#args }),
      },
      ...this.responseBase,
    }
  }
}

/** Builds a response that refreshes a view, or zones by their IDs ([[0208]]). */
export class RefreshResponseBuilder
  extends BaseResponseBuilder
  implements Respondable<RefreshResponse>
{
  /** The IDs of the zones to refresh. Empty refreshes the complete view. */
  #zones: string[]

  constructor(zones: string[]) {
    super()
    this.#zones = zones
  }

  [TO_RESPONSE](): RefreshResponse {
    return {
      kind: 'refresh',
      status: 200,
      ...(this.#zones.length > 0 && { zones: this.#zones }),
      ...this.responseBase,
    }
  }
}

/** Builds an expected error response ([[0100]]). */
export class ErrorResponseBuilder
  extends BaseResponseBuilder
  implements Respondable<ErrorResponse>
{
  #status: HttpErrorStatusCode
  #code: string
  #errors: ValidationError[] | undefined

  constructor(status: HttpErrorStatusCode, code: string) {
    super()
    this.#status = status
    this.#code = code
  }

  /** Sets the user or field errors. */
  setErrors(errors: ValidationError[]): this {
    this.#errors = errors
    return this
  }

  [TO_RESPONSE](): ErrorResponse {
    return {
      kind: 'error',
      status: this.#status,
      code: this.#code,
      ...(this.#errors !== undefined && this.#errors.length > 0 && { errors: this.#errors }),
      ...this.responseBase,
    }
  }
}
