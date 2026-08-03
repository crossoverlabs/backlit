/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ActionIssue, Tone } from '@backlit/contract'

import { E_ACTION_FAILED } from './errors.ts'
import { ActionResponse, RedirectResponse, RefreshResponse } from './action_response.ts'

/**
 * Everything one invocation knows, in one object — the action-side counterpart
 * of `ViewContext`. It is created once per invocation and handed to the
 * handler beside the validated payload.
 *
 * It carries the action's identity and the way to refuse a payload, and grows
 * from here: whatever an invocation needs to know or say back — who is calling,
 * what a success or a download looks like — belongs on this object, so the
 * handler's signature never changes to accommodate it.
 */
export class ActionContext {
  /** The resource the action belongs to. */
  readonly resource: string

  /** The action's id — unique within its resource. */
  readonly action: string

  /**
   * Takes the action this invocation is for.
   */
  constructor(invocation: { resource: string; action: string }) {
    this.resource = invocation.resource
    this.action = invocation.action
  }

  /**
   * Refuses the payload for a reason only the handler could know — an email
   * already taken, a card declined, a slot booked while the form was open. The
   * schema had no way to check any of it; this is where those checks live, and
   * this is how their verdict travels.
   *
   * A string is about the submission as a whole. A record is about named keys,
   * each entry a path into the payload and the message for it — which is the
   * same path the control holding that value registered under, so nothing has
   * to be mapped on the way to a form.
   *
   * A code names the kind of refusal, and travels with it. It is the only
   * vocabulary a refusal has for what it *was*, since the transport's is not
   * available to an action that an MCP tool and an agent also call — so this is
   * where an author says `E_EMAIL_TAKEN` instead of reaching for a number, and
   * a host that wants a finer status maps from it. Left off, the refusal is
   * `E_ACTION_FAILED`, which says only that the handler said no.
   *
   * ```ts
   * ctx.fail('Payment was declined by the issuer.', { code: 'E_PAYMENT_DECLINED' })
   * ctx.fail({ email: 'A customer with this email already exists.' })
   * ```
   *
   * It never returns: the issues go out as `E_ACTION_FAILED`, in the shape the
   * schema's own refusal takes, so nothing downstream asks which of the two
   * refused.
   */
  fail(failure: string | Record<string, string>, options?: { code?: string }): never {
    const issues: ActionIssue[] =
      typeof failure === 'string'
        ? [{ message: failure }]
        : Object.entries(failure).map(([path, message]) => ({ path, message }))

    const error = new E_ACTION_FAILED([`${this.resource}.${this.action}`], { cause: issues })

    // The class fixes the code for every instance it mints; an author naming
    // this refusal overrides it here, which is the one place that knows the
    // name. The constructor takes a code too, but its options are typed as
    // `ErrorOptions` alone, so it cannot be given one there.
    if (options?.code !== undefined) {
      error.code = options.code
    }

    throw error
  }

  /**
   * Says something to the person and leaves the screen alone — "Draft saved",
   * and nothing else happens.
   *
   * It is the plainest of the three responses and the base the others extend,
   * so anything it can say they can say too.
   */
  notify(notification: string | { text: string; title?: string; tone?: Tone }): ActionResponse {
    return new ActionResponse().notify(notification)
  }

  /**
   * Sends the person to another view once the action has run, optionally to
   * the row it is about — which is how a create lands on what it created
   * ([[0093]]).
   *
   * ```ts
   * return ctx.redirect('customers', 'detail', customer.id).notify('Customer created.')
   * ```
   */
  redirect(resource: string, view: string, rowId?: string | number): RedirectResponse {
    return new RedirectResponse(resource, view, rowId)
  }

  /**
   * Leaves the person where they are and has the screen fetch again. Naming
   * zones refreshes exactly those; naming none refreshes the page.
   *
   * ```ts
   * return ctx.refresh('basket').notify({ text: 'Recalculated.', tone: 'success' })
   * ```
   */
  refresh(...zones: string[]): RefreshResponse {
    return new RefreshResponse(zones)
  }
}

/**
 * What a row action's handler is handed: the same context, carrying the row the
 * invocation acts on as a required value ([[0093]]).
 *
 * It is the action-side twin of `RowViewContext`, and for the same reason — an
 * update written around the possibility of not knowing which row it updates is
 * a worse thing to write than one that is always told.
 *
 * The id arrives in the address rather than the payload, which is what keeps it
 * out of the schema's hands: what was typed is validated, and which row it
 * applies to is not something a submission can rewrite.
 */
export class RowActionContext extends ActionContext {
  /** The row this invocation acts on. */
  readonly rowId: string

  /**
   * Takes the action this invocation is for and the row it acts on.
   */
  constructor(invocation: { resource: string; action: string; rowId: string }) {
    super(invocation)
    this.rowId = invocation.rowId
  }
}
