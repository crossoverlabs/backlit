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
 * One thing wrong with a submission. It is the whole vocabulary of a failure:
 * whatever refused the payload — the action's schema or its handler — says it
 * in these terms, so every caller reads one shape ([[0083]] keeps the action
 * callable by a form, an MCP tool and an agent alike).
 */
export type ActionIssue = {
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
 * action can say that survives leaving the screen, which is why it is carried
 * beside the outcome rather than inside it: a notice makes sense whether the
 * page then navigates, refreshes, or does neither.
 *
 * The tone is the same closed set everything presentational-by-meaning names
 * ([[0053]]), so a notice sorts with badges and stats rather than inventing a
 * severity scale of its own.
 */
export type ActionNotification = {
  tone?: Tone
  /** An optional heading over the text, for a notice that needs one. */
  title?: string
  /** What the notice says. */
  text: string
}

/**
 * What the screen does once the action has run. There is exactly one, and that
 * is the point: a handler returns a redirect or a refresh, never both, so
 * "which wins" is not a rule a host could get wrong — the other is
 * unrepresentable.
 *
 * Both name identity and never an address ([[0004]]). A redirect names the
 * resource and view to go to; a refresh names zones already on the page, which
 * the client refreshes exactly as a zone control does ([[0023]]).
 */
export type ActionOutcome =
  | {
      kind: 'redirect'
      resource: string
      view: string
      /**
       * The row to land on, when the view named is a row view ([[0093]]).
       * Carried as a string because an address is a string wherever it lands,
       * whatever the store calls its keys.
       */
      rowId?: string
    }
  | {
      kind: 'refresh'
      /**
       * The zones to refresh, by the ids they carry in the view. Left off, the
       * whole page refreshes — which is what an action that changed something
       * unnamed, or everything, means.
       */
      zones?: string[]
    }

/**
 * What an invocation answers with. A refused payload is an ordinary outcome
 * rather than a transport failure — the request arrived, ran and was answered —
 * so it is a value here and not an exception, the same way a missing view is a
 * `null` and not a throw.
 *
 * A success says what to tell the person and what the screen does next, and
 * both are optional: an action that returns nothing has nothing to say, and
 * `{ ok: true }` alone remains a complete answer.
 *
 * The two sit apart because they are answered by different things — the notice
 * is authored, the outcome is structural — and because a refusal will want to
 * carry a notice one day without also carrying somewhere to go.
 */
export type ActionResult =
  | { ok: true; notify?: ActionNotification[]; outcome?: ActionOutcome }
  | {
      ok: false
      /**
       * What kind of refusal this was, machine-readable — `E_ACTION_VALIDATION_FAILED`
       * when the schema refused, and whatever the handler named when it did.
       *
       * The code is where the meaning of a refusal lives, because the transport's
       * own vocabulary cannot hold it: every refusal answers one status, and an
       * MCP tool or an agent calling the same action has no status at all. An
       * author names the failure and never reaches for a number; a host that wants
       * a finer status maps from here, which is the host's policy and not the
       * action's business.
       */
      code: string
      issues: ActionIssue[]
    }
