/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Notification, ResponseBase, Tone } from '@backlit/contract'

import { TO_RESPONSE } from './symbols.ts'
import type { Respondable, ValidActionResponse } from './types.ts'

/** Builds a successful response and collects notifications. */
export class ResponseBuilder implements Respondable<ValidActionResponse> {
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

  /** Creates the protocol response. */
  [TO_RESPONSE](): ValidActionResponse {
    return { kind: 'success', status: 200, ...this.responseBase }
  }
}

/** Builds a redirect to a Backlit view. */
export class RedirectResponseBuilder extends ResponseBuilder {
  #resource: string
  #view: string
  #args: string[] | undefined

  constructor(resource: string, view: string, args?: (string | number)[]) {
    super()
    this.#resource = resource
    this.#view = view
    this.#args = args === undefined ? undefined : args.map(String)
  }

  override [TO_RESPONSE](): ValidActionResponse {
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

/** Builds a response that refreshes a view or its zones. */
export class RefreshResponseBuilder extends ResponseBuilder {
  #zones: string[]

  constructor(zones: string[]) {
    super()
    this.#zones = zones
  }

  override [TO_RESPONSE](): ValidActionResponse {
    return {
      kind: 'refresh',
      status: 200,
      ...(this.#zones.length > 0 && { zones: this.#zones }),
      ...this.responseBase,
    }
  }
}
