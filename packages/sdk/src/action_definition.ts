/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { ValidationError } from '@backlit/contract'

import { TO_RESPONSE } from './symbols.ts'
import { RequestContext } from './request_context.ts'
import { SuccessResponseBuilder } from './action_response.ts'
import type {
  ActionAddress,
  ActionHandler,
  ParamNames,
  ParamValues,
  ValidActionResponse,
} from './types.ts'
import { E_ACTION_FAILED, E_ACTION_VALIDATION_FAILED, E_MISSING_PARAMS } from './errors.ts'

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
  Name extends string,
  Schema extends StandardSchemaV1,
  Params extends ParamNames = readonly [],
> {
  /** The resource this action belongs to. */
  readonly resource: Resource

  /** The action's name, unique within its resource. */
  readonly name: Name

  /**
   * The params this action declares ([[0094]]): the names, in the order the
   * address tail carries their values. An action that declares none is
   * complete on its own.
   */
  readonly params: Params

  /** Validates every payload, whoever the caller is. */
  readonly schema: Schema

  /** Runs with the action request context. */
  #handler: ActionHandler<Schema, Params>

  /**
   * Takes the resource this action belongs to, the action's name, its declared
   * params, its schema and its handler.
   */
  constructor(
    resource: Resource,
    name: Name,
    params: Params,
    schema: Schema,
    handler: ActionHandler<Schema, Params>
  ) {
    this.resource = resource
    this.name = name
    this.params = params
    this.schema = schema
    this.#handler = handler
  }

  /**
   * Turns a standard schema's issues into the contract's errors, which is the
   * complete set of validation data that a caller receives.
   *
   * The path is where the two disagree. A schema addresses a value with an
   * array of segments, each either a key or an object wrapping one; the wire
   * addresses it with the string the value travelled under — `lines.0.qty` —
   * because that is also the name the control holding it registered with, and a
   * renderer that has to rebuild the string is a renderer that can get it
   * wrong. A path of no segments is left off entirely: the error is about the
   * payload, not a key.
   */
  #toErrors(issues: readonly StandardSchemaV1.Issue[]): ValidationError[] {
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
   * Fills the declared params from the ordered values of an invocation,
   * refusing one that does not carry every declared value. It throws rather
   * than returning an error response because the payload is not the problem.
   * The host returns status `404` before it calls the resolver.
   */
  #fill(values: string[]): ParamValues<Params> {
    if (values.length < this.params.length) {
      throw new E_MISSING_PARAMS([this.resource, this.name])
    }

    return Object.fromEntries(
      this.params.map((name, index) => [name, values[index]])
    ) as ParamValues<Params>
  }

  /**
   * Builds the context for one invocation from the args the address carried.
   * Args beyond the declaration are simply not read.
   */
  protected createContext<Data>(
    values: string[],
    paramValues: ParamValues<Params>,
    data: Data
  ): RequestContext<'action', Params, Data> {
    return new RequestContext<'action', Params, Data>({
      kind: 'action',
      resource: this.resource,
      name: this.name,
      args: values.slice(0, this.params.length),
      paramValues,
      data,
    })
  }

  /**
   * The action's complete address ([[0094]]), from the ordered args for its
   * declared params. The key is the address's string form —
   * `resource/action/…args` — derived here and never carried on the wire. A
   * number is taken as readily as a string and becomes one on the way out.
   */
  address(values: (string | number)[] = []): ActionAddress {
    const args = values.map(String)

    if (args.length < this.params.length) {
      throw new E_MISSING_PARAMS([this.resource, this.name])
    }

    return {
      resource: this.resource,
      action: this.name,
      args,
      key: [this.resource, this.name, ...args].join('/'),
    }
  }

  /**
   * Runs the payload through the schema and returns the standard result —
   * either the validated payload or the issues. Nothing is thrown here, so a
   * caller that wants to inspect them without an exception can.
   */
  async validate(
    input: unknown
  ): Promise<StandardSchemaV1.Result<StandardSchemaV1.InferOutput<Schema>>> {
    return await this.schema['~standard'].validate(input)
  }

  /**
   * Validates the payload and runs the handler with one action context. The
   * validated data is available through `ctx.data`.
   *
   * A payload the schema refuses throws `E_ACTION_VALIDATION_FAILED` with the
   * schema's issues on `cause`, so a host decides what an error becomes — a
   * response status, errors mapped back onto a form — without this class
   * knowing any caller exists.
   */
  async execute(input: unknown, values: string[] = []): Promise<unknown> {
    // The address is judged first. An action reached without its declared
    // params was never addressed at all, which is different from a
    // payload that does not pass — and validating first would report the
    // second when the first is what went wrong.
    const paramValues = this.#fill(values)

    const result = await this.validate(input)
    if (result.issues) {
      throw new E_ACTION_VALIDATION_FAILED([`${this.resource}/${this.name}`], {
        cause: result.issues,
      })
    }

    const ctx = this.createContext(values, paramValues, result.value)
    return await this.#handler(ctx)
  }

  /**
   * Runs the action and returns its protocol response.
   *
   * Schema and handler rejections return an error response with status `422`.
   * Unexpected errors continue to throw. `execute` remains for callers that
   * need the exception behavior.
   */
  async attempt(input: unknown, values: string[] = []): Promise<ValidActionResponse> {
    try {
      const returned = await this.execute(input, values)

      // A handler that built a response said something about what happens
      // next. Any other return value means that the action completed.
      return returned instanceof SuccessResponseBuilder
        ? returned[TO_RESPONSE]()
        : { kind: 'success', status: 200 }
    } catch (error) {
      if (error instanceof E_ACTION_VALIDATION_FAILED) {
        return {
          kind: 'error',
          status: 422,
          code: error.code ?? 'E_ACTION_VALIDATION_FAILED',
          errors: this.#toErrors(error.cause as StandardSchemaV1.Issue[]),
        }
      }

      if (error instanceof E_ACTION_FAILED) {
        return {
          kind: 'error',
          status: 422,
          code: error.code ?? 'E_ACTION_FAILED',
          errors: error.cause as ValidationError[],
        }
      }

      throw error
    }
  }
}
