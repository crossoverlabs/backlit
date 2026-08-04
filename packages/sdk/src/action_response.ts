/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ActionNotification, ActionResponse, Tone } from '@backlit/contract'

import { TO_RESPONSE } from './symbols.ts'

/**
 * What a handler returns when it has something to say and nothing to do about
 * the screen: a bare response — notifications, and that is all.
 *
 * It is also the base the other responses extend, which is what makes
 * `notify()` chain off any of them. Notifications live here rather than on
 * each because a notification makes sense whichever response it travels with —
 * and because an action that only wants to say "Draft saved" must have
 * somewhere to say it from ([[0092]]).
 */
export class BareResponse {
  /**
   * The notifications, in the order they were added and the order they are
   * shown.
   */
  #notifications: ActionNotification[] = []

  /**
   * The notifications gathered so far, for a subclass building its own wire
   * shape. Present only when there are any, so a response that never notified
   * leaves the key off entirely.
   */
  protected get notifications(): { notify?: ActionNotification[] } {
    return this.#notifications.length > 0 ? { notify: this.#notifications } : {}
  }

  /**
   * Adds a notification. A string is the text of a neutral one, which is the
   * common case; the object form is for a notification that carries a tone or
   * a title.
   *
   * It returns the response, so it chains off whichever one the handler is
   * building:
   *
   * ```ts
   * return ctx.redirect('customers', 'list').notify('Customer created.')
   * ```
   */
  notify(notification: string | { text: string; title?: string; tone?: Tone }): this {
    this.#notifications.push(
      typeof notification === 'string' ? { text: notification } : notification
    )

    return this
  }

  /**
   * Builds the response that crosses the wire. Anything never set is left off
   * entirely, so a response that only notified is
   * `{ ok: true, kind: 'bare', notify: [...] }` and nothing more.
   */
  [TO_RESPONSE](): ActionResponse {
    return { ok: true, kind: 'bare', ...this.notifications }
  }
}

/**
 * Sends the person somewhere else once the action has run — the answer for a
 * create that should land on what it created, or on the list it joined.
 *
 * Its target names identity and never a URL ([[0004]]): the resource, the
 * view, and the values the view is addressed with. The client builds the URL
 * from those, the same as every other address in Backlit.
 */
export class RedirectResponse extends BareResponse {
  /** The resource to go to. */
  #resource: string

  /** The view on that resource. */
  #view: string

  /** The values that view is addressed with, in declared order. */
  #params: string[] | undefined

  /**
   * Takes where to go: a resource, a view on it, and the values the view is
   * addressed with when it declares params ([[0094]]), in declared order. A
   * number is taken as readily as a string, since a store's keys are its own
   * business, and becomes a string on the way out — an address is strings
   * wherever it lands.
   */
  constructor(resource: string, view: string, params?: (string | number)[]) {
    super()
    this.#resource = resource
    this.#view = view
    this.#params = params === undefined ? undefined : params.map(String)
  }

  override [TO_RESPONSE](): ActionResponse {
    return {
      ok: true,
      kind: 'redirect',
      target: {
        resource: this.#resource,
        view: this.#view,
        ...(this.#params !== undefined && this.#params.length > 0 && { params: this.#params }),
      },
      ...this.notifications,
    }
  }
}

/**
 * Leaves the person where they are and has the screen fetch again — the answer
 * for approving, archiving, recalculating, and everything else that changes
 * what is already shown without moving anywhere.
 *
 * Naming zones refreshes exactly those, which is the unit of independent
 * refresh the protocol already has ([[0021]]); naming none refreshes the page.
 */
export class RefreshResponse extends BareResponse {
  /** The zones to refresh, or none for the whole page. */
  #zones: string[]

  /**
   * Takes the names of the zones to refresh. Called with none, the whole page
   * refreshes — which is what an action that changed something unnamed means.
   */
  constructor(zones: string[]) {
    super()
    this.#zones = zones
  }

  override [TO_RESPONSE](): ActionResponse {
    return {
      ok: true,
      kind: 'refresh',
      ...(this.#zones.length > 0 && { zones: this.#zones }),
      ...this.notifications,
    }
  }
}
