/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { ActionIssue, ActionResult } from '@backlit/contract'

import { TO_RESULT } from './symbols.ts'
import type { ActionHandler } from './types.ts'
import { ActionContext, RowActionContext } from './action_context.ts'
import { ActionResponse } from './action_response.ts'
import { E_ACTION_FAILED, E_ACTION_VALIDATION_FAILED, E_ROW_ID_REQUIRED } from './errors.ts'

/**
 * An action registered on a resource: a validation schema and a function, and
 * nothing else — every other concern lives inside the callback. It stays this
 * dumb because a form is only one of its callers ([[0083]]): an MCP tool
 * invokes it, an agent invokes it, and each of them gets the same validation
 * because the action owns it.
 *
 * The schema is any standard schema, since Backlit ships no validation of its
 * own. It is also the source of truth for what may be submitted — a form
 * created from this action checks its field names against the schema's input
 * at compile time, which is the binding [[0083]] records.
 */
export class ActionDefinition<
  Resource extends string,
  Id extends string,
  Schema extends StandardSchemaV1,
> {
  /** The resource this action belongs to. */
  readonly resource: Resource

  /** The action's id, unique within its resource. */
  readonly id: Id

  /** Validates every payload, whoever the caller is. */
  readonly schema: Schema

  /** Runs with the validated payload. */
  #handler: ActionHandler<Schema>

  /**
   * Turns a standard schema's issues into the contract's, which is the whole of
   * what a caller outside the code is told about a refusal.
   *
   * The path is where the two disagree. A schema addresses a value with an
   * array of segments, each either a key or an object wrapping one; the wire
   * addresses it with the string the value travelled under — `lines.0.qty` —
   * because that is also the name the control holding it registered with, and a
   * renderer that has to rebuild the string is a renderer that can get it
   * wrong. A path of no segments is left off entirely: the issue is about the
   * submission, not a key.
   */
  #toIssues(issues: readonly StandardSchemaV1.Issue[]): ActionIssue[] {
    return issues.map((issue) => {
      const segments = (issue.path ?? []).map((segment) =>
        typeof segment === 'object' ? String(segment.key) : String(segment)
      )

      return {
        ...(segments.length > 0 && { path: segments.join('.') }),
        message: issue.message,
      }
    })
  }

  /**
   * Takes the resource this action belongs to, the action's id, its schema and
   * its handler.
   */
  constructor(resource: Resource, id: Id, schema: Schema, handler: ActionHandler<Schema>) {
    this.resource = resource
    this.id = id
    this.schema = schema
    this.#handler = handler
  }

  /**
   * The action's unique name — the resource's name dot the action's id. It is
   * how anything outside the code addresses the action, and what a form node
   * carries to say where it submits.
   */
  get name(): `${Resource}.${Id}` {
    return `${this.resource}.${this.id}`
  }

  /**
   * Runs the payload through the schema and returns the standard result —
   * either the validated value or the issues. Nothing is thrown here, so a
   * caller that wants to inspect issues without an exception can.
   */
  async validate(
    input: unknown
  ): Promise<StandardSchemaV1.Result<StandardSchemaV1.InferOutput<Schema>>> {
    return await this.schema['~standard'].validate(input)
  }

  /**
   * Validates the payload and runs the handler with the validated value and a
   * context for this invocation, created here the way a request creates its
   * `ViewContext`.
   *
   * A payload the schema refuses throws `E_ACTION_VALIDATION_FAILED` with the
   * schema's issues on `cause`, so a host decides what a failure becomes — a
   * response status, issues mapped back onto a form — without this class
   * knowing any caller exists.
   */
  async execute(input: unknown, rowId?: string): Promise<unknown> {
    // The address is judged first. A row action reached without a row was
    // never addressed at all, which is a different failure from a payload that
    // does not pass — and validating first would report the second when the
    // first is what went wrong.
    const ctx = this.context(rowId)

    const result = await this.validate(input)
    if (result.issues) {
      throw new E_ACTION_VALIDATION_FAILED([this.name], { cause: result.issues })
    }

    return await this.#handler(result.value, ctx)
  }

  /**
   * Whether this action is invoked against a row ([[0093]]). A plain action is
   * not; a row action is.
   *
   * It is here for the host, which reads it to judge an address before the
   * schema runs — an update reached without a row, and a create reached with
   * one, are both addresses that do not exist.
   *
   * A row action narrows this to the literal `true`, so the two are
   * distinguishable to a caller that must be handed one and not the other.
   */
  get needsRow(): boolean {
    return false
  }

  /**
   * Builds the context for one invocation. A plain action is not invoked
   * against a row, so an id arriving here is read by nothing.
   */
  protected context(_rowId?: string): ActionContext {
    return new ActionContext({ resource: this.resource, action: this.id })
  }

  /**
   * Runs the action and answers with the result that crosses the wire — the
   * same invocation as `execute`, reported rather than thrown.
   *
   * A refusal is an ordinary outcome here: the payload arrived, was judged and
   * was answered, which is not the same event as the request falling over. So
   * both refusals — the schema's and the handler's `ctx.fail()` — come back as
   * `{ ok: false }` with their issues, in one shape, and a caller never asks
   * which of the two said no. Anything else thrown is a fault in the handler
   * and still travels as an exception, because a host owes that a different
   * response than a rejected email address.
   *
   * What each refusal *was* rides on its code — the error's own, which is the
   * validation code when the schema refused and whatever the handler named
   * when it did. The two refusals share a shape and stay distinguishable, and
   * neither had to know what a status is.
   *
   * `execute` remains for callers that want the exception: an MCP tool or an
   * agent reads a throw more naturally than a discriminated union, and neither
   * has a field to hang a message on.
   */
  async attempt(input: unknown, rowId?: string): Promise<ActionResult> {
    try {
      const returned = await this.execute(input, rowId)

      // A handler that built a response said something about what happens
      // next; one that returned anything else — a record, nothing at all —
      // said only that it worked, which is a complete answer on its own.
      return returned instanceof ActionResponse ? returned[TO_RESULT]() : { ok: true }
    } catch (error) {
      if (error instanceof E_ACTION_VALIDATION_FAILED) {
        return {
          ok: false,
          code: error.code ?? 'E_ACTION_VALIDATION_FAILED',
          issues: this.#toIssues(error.cause as StandardSchemaV1.Issue[]),
        }
      }

      if (error instanceof E_ACTION_FAILED) {
        return {
          ok: false,
          code: error.code ?? 'E_ACTION_FAILED',
          issues: error.cause as ActionIssue[],
        }
      }

      throw error
    }
  }
}

/**
 * An action invoked against one row — update, archive, cancel ([[0093]]).
 *
 * It differs from a plain action in the two ways a row view differs from a
 * collection view, and no others. Its handler is given a `RowActionContext`,
 * where the row is a required value, and it is addressed with that row:
 * `resource/actions/action/:id`.
 *
 * The schema is unchanged and still describes only what was typed. The row is
 * not in it and never should be — a payload that could name its own row is a
 * payload that can be pointed at someone else's.
 */
export class RowActionDefinition<
  Resource extends string,
  Id extends string,
  Schema extends StandardSchemaV1,
> extends ActionDefinition<Resource, Id, Schema> {
  override get needsRow(): true {
    return true
  }

  /**
   * Builds the context, refusing an invocation that named no row. It throws
   * rather than reporting a refusal because this is not the payload being
   * wrong: the address never named what to act on, which a host answers as a
   * not-found before the schema is ever consulted.
   */
  protected override context(rowId?: string): RowActionContext {
    if (rowId === undefined) {
      throw new E_ROW_ID_REQUIRED([this.resource, this.id])
    }

    return new RowActionContext({ resource: this.resource, action: this.id, rowId })
  }
}
