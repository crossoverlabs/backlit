/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ActionNotification, ActionOutcome, ActionResult, Tone } from '@backlit/contract'

import { TO_RESULT } from './symbols.ts'

/**
 * What a handler returns when it has something to say and nothing to do about
 * the screen: a run of notices, and that is all.
 *
 * It is also the base the other responses extend, which is what makes
 * `notify()` chain off any of them. Notices live here rather than on each
 * because a notice makes sense whichever outcome it travels with — and because
 * an action that only wants to say "Draft saved" must have somewhere to say it
 * from ([[0092]]).
 */
export class ActionResponse {
  /** The notices, in the order they were added and the order they are shown. */
  #notifications: ActionNotification[] = []

  /**
   * Adds a notice. A string is the text of a neutral one, which is the common
   * case; the object form is for a notice that carries a tone or a heading.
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
   * The outcome this response carries, or nothing when it carries none. The
   * base has none — it says something and leaves the screen alone — and each
   * subclass answers with its own.
   */
  protected outcome(): ActionOutcome | undefined {
    return undefined
  }

  /**
   * Builds the result that crosses the wire. Anything never set is left off
   * entirely, so a response that only notified is `{ ok: true, notify: [...] }`
   * and nothing more.
   */
  [TO_RESULT](): ActionResult {
    const outcome = this.outcome()

    return {
      ok: true,
      ...(this.#notifications.length > 0 && { notify: this.#notifications }),
      ...(outcome !== undefined && { outcome }),
    }
  }
}

/**
 * Sends the person somewhere else once the action has run — the answer for a
 * create that should land on what it created, or on the list it joined.
 *
 * It names identity and never an address ([[0004]]): the resource, the view,
 * and the row when that view is addressed by one. The client builds the URL
 * from those, the same as every other address in Backlit.
 */
export class RedirectResponse extends ActionResponse {
  /** The resource to go to. */
  #resource: string

  /** The view on that resource. */
  #view: string

  /** The row that view is about, when it is a row view. */
  #rowId: string | undefined

  /**
   * Takes where to go: a resource, a view on it, and optionally the row that
   * view is addressed by ([[0093]]). A number is taken as readily as a string,
   * since a store's keys are its own business, and becomes a string on the way
   * out — an address is a string wherever it lands.
   */
  constructor(resource: string, view: string, rowId?: string | number) {
    super()
    this.#resource = resource
    this.#view = view
    this.#rowId = rowId === undefined ? undefined : String(rowId)
  }

  protected override outcome(): ActionOutcome {
    return {
      kind: 'redirect',
      resource: this.#resource,
      view: this.#view,
      ...(this.#rowId !== undefined && { rowId: this.#rowId }),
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
export class RefreshResponse extends ActionResponse {
  /** The zones to refresh, or none for the whole page. */
  #zones: string[]

  /**
   * Takes the ids of the zones to refresh. Called with none, the whole page
   * refreshes — which is what an action that changed something unnamed means.
   */
  constructor(zones: string[]) {
    super()
    this.#zones = zones
  }

  protected override outcome(): ActionOutcome {
    return {
      kind: 'refresh',
      ...(this.#zones.length > 0 && { zones: this.#zones }),
    }
  }
}
