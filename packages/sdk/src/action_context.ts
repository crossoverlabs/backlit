/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ActionError, Tone } from '@backlit/contract'

import { E_ACTION_FAILED } from './errors.ts'
import { BareResponse, RedirectResponse, RefreshResponse } from './action_response.ts'

import type { ParamNames, ParamValues } from './types.ts'

/**
 * Everything one invocation knows, in one object — the action-side counterpart
 * of `ViewContext`. It is created once per invocation and handed to the
 * handler beside the validated payload.
 *
 * The generic is the action's declared param names, so `ctx.params` reads back
 * exactly what was declared ([[0094]]). It carries the action's identity and
 * the way to refuse a payload, and grows from here: whatever an invocation
 * needs to know or say back belongs on this object, so the handler's signature
 * never changes to accommodate it.
 */
export class ActionContext<Params extends ParamNames = ParamNames> {
  /** The resource the action belongs to. */
  readonly resource: string

  /** The action's name — unique within its resource. */
  readonly action: string

  /**
   * The values the action was addressed with, in declared order — the address
   * tail ([[0094]]). They arrive in the address rather than the payload, which
   * is what keeps them out of the schema's hands: what was typed is validated,
   * and which record the invocation applies to is not something a payload can
   * rewrite.
   */
  readonly params: string[]

  /**
   * The same values keyed by the declared names, typed from the declaration —
   * what a handler reads. An action that declares no params gets an empty
   * record.
   */
  readonly paramValues: ParamValues<Params>

  /**
   * Takes the action this invocation is for, and the params it was addressed
   * with — ordered as the address carried them, named for the handler.
   */
  constructor(invocation: {
    resource: string
    action: string
    params?: string[]
    paramValues?: ParamValues<Params>
  }) {
    this.resource = invocation.resource
    this.action = invocation.action
    this.params = invocation.params ?? []
    this.paramValues = invocation.paramValues ?? ({} as ParamValues<Params>)
  }

  /**
   * Refuses the payload for a reason only the handler could know — an email
   * already taken, a card declined, a slot booked while the form was open. The
   * schema had no way to check any of it; this is where those checks live, and
   * this is how their verdict travels.
   *
   * A string is about the payload as a whole. A record is about named keys,
   * each entry a path into the payload and the message for it — which is the
   * same path the control holding that value registered under, so nothing has
   * to be mapped on the way to a form.
   *
   * A code names the kind of failure, and travels with it. It is the only
   * vocabulary a failure has for what it *was*, since the transport's is not
   * available to an action that an MCP tool and an agent also call — so this is
   * where an author says `E_EMAIL_TAKEN` instead of reaching for a number, and
   * a host that wants a finer status maps from it. Left off, the failure is
   * `E_ACTION_FAILED`, which says only that the handler said no.
   *
   * ```ts
   * ctx.fail('Payment was declined by the issuer.', { code: 'E_PAYMENT_DECLINED' })
   * ctx.fail({ email: 'A customer with this email already exists.' })
   * ```
   *
   * It never returns: the errors go out as `E_ACTION_FAILED`, in the shape the
   * schema's own refusal takes, so nothing downstream asks which of the two
   * said no.
   */
  fail(failure: string | Record<string, string>, options?: { code?: string }): never {
    const errors: ActionError[] =
      typeof failure === 'string'
        ? [{ message: failure }]
        : Object.entries(failure).map(([path, message]) => ({ path, message }))

    const error = new E_ACTION_FAILED([`${this.resource}/${this.action}`], { cause: errors })

    // The class fixes the code for every instance it mints; an author naming
    // this failure overrides it here, which is the one place that knows the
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
   * It is the bare response and the base the others extend, so anything it can
   * say they can say too.
   */
  notify(notification: string | { text: string; title?: string; tone?: Tone }): BareResponse {
    return new BareResponse().notify(notification)
  }

  /**
   * Sends the person to another view once the action has run, with the values
   * the view is addressed by — which is how a create lands on what it created.
   * The values are given in the view's declared order ([[0094]]); a number is
   * carried as the string an address is made of.
   *
   * ```ts
   * return ctx.redirect('customers', 'detail', [customer.id]).notify('Customer created.')
   * ```
   */
  redirect(resource: string, view: string, params?: (string | number)[]): RedirectResponse {
    return new RedirectResponse(resource, view, params)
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
