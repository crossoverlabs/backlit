/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from './tone.ts'

/**
 * One thing wrong with a payload. It is the whole vocabulary of a failure:
 * whatever refused the payload — the action's schema or its handler — says it
 * in these terms, so every caller reads one shape ([[0083]] keeps the action
 * callable by a form, an MCP tool and an agent alike).
 */
export type ActionError = {
  /**
   * The key the message is about, dotted through nesting and indexed through
   * arrays — `email`, `shipTo.postcode`, `lines.0.qty`. It is the path the
   * value travelled under in the payload, which is also the name the control
   * that holds it registered with, so a renderer needs no map to place it.
   *
   * Left off when nothing on screen owns the message: a refinement across two
   * fields names neither, and a card declined names no field at all.
   */
  path?: string
  /** What to tell the person who submitted. */
  message: string
}

/**
 * Something to tell the person after the action ran. It is the one thing an
 * action can say that survives leaving the screen, which is why it rides on
 * every success kind rather than living inside one: a notification makes sense
 * whether the page then navigates, refreshes, or does neither.
 *
 * The tone is the same closed set everything presentational-by-meaning names
 * ([[0053]]), so a notification sorts with badges and stats rather than
 * inventing a severity scale of its own.
 */
export type ActionNotification = {
  tone?: Tone
  /** An optional title over the text, for a notification that needs one. */
  title?: string
  /** What the notification says. */
  text: string
}

/**
 * What an invocation answers with — one response, of one kind. The successes
 * sit at the same level, so a handler answers with a bare response, a redirect
 * response or a refresh response, never a combination: "which wins" is not a
 * rule a host could get wrong, because the combination is unrepresentable.
 *
 * A failure is an ordinary answer rather than a transport error — the request
 * arrived, ran and was answered — so it is a value here and not an exception,
 * the same way a missing view is a `null` and not a throw.
 */
export type ActionResponse =
  /** A bare response: something to say, nowhere to go, nothing to reload. */
  | {
      ok: true
      kind: 'bare'
      notify?: ActionNotification[]
    }
  /**
   * A redirect response. Its target names identity and never a URL
   * ([[0004]]): the resource and view to go to, and the args the view is
   * addressed with — the address tail, in declared order ([[0094]], [[0098]]),
   * carried as strings because an address is strings wherever it lands. `args`
   * is left off for a view without params.
   */
  | {
      ok: true
      kind: 'redirect'
      target: {
        resource: string
        view: string
        args?: string[]
      }
      notify?: ActionNotification[]
    }
  /**
   * A refresh response: zones already on the page to reload, by the names
   * they carry in the view — refreshed exactly as a zone control does
   * ([[0023]]). None named means the whole page, which is what an action that
   * changed something unnamed, or everything, means.
   */
  | {
      ok: true
      kind: 'refresh'
      zones?: string[]
      notify?: ActionNotification[]
    }
  /**
   * A failure: what kind is machine-readable in `code` —
   * `E_ACTION_VALIDATION_FAILED` when the schema refused, and whatever the
   * handler named when it did. The code is where the meaning of a failure
   * lives, because the transport's own vocabulary cannot hold it: every
   * failure answers one status, and an MCP tool or an agent calling the same
   * action has no status at all. An author names the failure and never
   * reaches for a number; a host that wants a finer status maps from here,
   * which is the host's policy and not the action's business.
   */
  | {
      ok: false
      code: string
      errors: ActionError[]
    }
