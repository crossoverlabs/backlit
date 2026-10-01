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
import type { RequestContext } from './request_context.ts'
import { toAgentInputSchema, toAgentParamKeys } from './utils.ts'
import type {
  ActionAddress,
  ActionHandler,
  AgentOptions,
  AgentTool,
  ParamNames,
  ValidActionResponse,
} from './types.ts'
import {
  E_ACTION_FAILED,
  E_ACTION_VALIDATION_FAILED,
  E_AGENT_PARAM_COLLISION,
  E_AGENT_SCHEMA_WITHOUT_JSON,
  E_DUPLICATE_CALLBACK,
  E_MISSING_CALLBACK,
  E_MISSING_PARAMS,
} from './errors.ts'

/** The JSON Schema converter a Standard JSON Schema carries, when it does. */
type JsonSchemaConverter = {
  jsonSchema?: {
    input(options: { target: string }): Record<string, unknown>
  }
}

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

  /** Runs with the action request context; `undefined` until `use`. */
  #handler: ActionHandler<Schema, Params> | undefined

  /** What an author said about this action for agents, when they said anything. */
  #agentOptions: AgentOptions | undefined

  /** Whether a request can reach this action without a signed-in user ([[0204]]). */
  #isPublic = false

  /**
   * Takes the resource this action belongs to, the action's name, its declared
   * params and its schema. The handler comes through `use` ([[0195]]).
   */
  constructor(resource: Resource, name: Name, params: Params, schema: Schema) {
    this.resource = resource
    this.name = name
    this.params = params
    this.schema = schema
  }

  /**
   * Attaches the handler ([[0195]]). This method has no type parameters and
   * the definition's are fixed, so the constant that holds the result gets
   * its type before the handler's body is looked at. A handler can then
   * redirect to a view whose resolver builds a form from this action.
   *
   * ```ts
   * const update = customers.action('update', ['id'], schema).use(async (ctx) => { ... })
   * ```
   */
  use(handler: ActionHandler<Schema, Params>): ActionDefinition<Resource, Name, Schema, Params> {
    if (this.#handler !== undefined) {
      throw new E_DUPLICATE_CALLBACK(['action', this.name, this.resource])
    }

    this.#handler = handler
    return this
  }

  /** Whether `use` gave this action its handler. The app checks it at load. */
  get hasCallback(): boolean {
    return this.#handler !== undefined
  }

  /**
   * Marks this action public ([[0204]]). An action is private by default. A
   * middleware reads the flag from `ctx.isPublic`.
   *
   * ```ts
   * auth.action('sign_in', schema).public().use(...)
   * ```
   */
  public(): this {
    this.#isPublic = true
    return this
  }

  /** Whether `public` marked this action public ([[0204]]). */
  get isPublic(): boolean {
    return this.#isPublic
  }

  /**
   * Makes this action usable by agents. The description is the opt-in: an
   * agent tool builder turns every action with agent options into a tool,
   * named `resource_action`, that a model calls with the action's params and
   * payload fields together. The schema validates the payload the same way
   * it validates a form's ([[0083]]).
   */
  setAgentOptions(options: AgentOptions): this {
    this.#agentOptions = options
    return this
  }

  /** The agent options an author gave this action, or `undefined` for none. */
  get agentOptions(): AgentOptions | undefined {
    return this.#agentOptions
  }

  /**
   * The tool a model calls to run this action, or `undefined` when the
   * action has no agent options. The input is the params followed by the
   * schema's own fields, as one flat object, so the schema must convert to
   * JSON Schema and no param may share a key with a field. The tool is
   * data: the host runs it through `app.handleAction` with the params bound
   * to args and the rest as the payload.
   */
  toAgentTool(): AgentTool | undefined {
    if (this.#agentOptions === undefined) {
      return undefined
    }

    const address = `${this.resource}/${this.name}`
    const converter = (this.schema['~standard'] as JsonSchemaConverter).jsonSchema
    if (converter === undefined) {
      throw new E_AGENT_SCHEMA_WITHOUT_JSON([address])
    }

    const payload = converter.input({ target: 'draft-2020-12' })
    const fields = (payload.properties as Record<string, unknown> | undefined) ?? {}
    for (const param of this.params) {
      if (Object.hasOwn(fields, param)) {
        throw new E_AGENT_PARAM_COLLISION([address, param])
      }
    }

    return {
      name: `${this.resource}_${this.name}`,
      description: this.#agentOptions.description,
      source: { resource: this.resource, action: this.name },
      input: toAgentInputSchema(toAgentParamKeys(this.params), payload),
      mutates: true,
    }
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
   * The action's complete address ([[0094]]), from the ordered args for its
   * declared params. The key is the address's string form —
   * `resource/action/…args` — derived here and never carried on the wire. A
   * number is taken as readily as a string and becomes one on the way out.
   */
  getAddress(values: (string | number)[] = []): ActionAddress {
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
   * Validates the payload and runs the handler with the context the kernel
   * created ([[0109]]). The context holds the parsed body; this replaces it
   * with the schema's validated output, so the handler reads validated data
   * from `ctx.data`.
   *
   * A payload the schema refuses throws `E_ACTION_VALIDATION_FAILED` with the
   * schema's issues on `cause`, so a host decides what an error becomes — a
   * response status, errors mapped back onto a form — without this class
   * knowing any caller exists.
   */
  async execute(
    ctx: RequestContext<'action', Params, StandardSchemaV1.InferOutput<Schema>>
  ): Promise<ValidActionResponse> {
    if (this.#handler === undefined) {
      throw new E_MISSING_CALLBACK(['action', this.name, this.resource])
    }

    // The params are filled first. An action reached without its declared
    // params was never addressed at all, which is different from a
    // payload that does not pass — and validating first would report the
    // second when the first is what went wrong.
    ctx.fillParams(this.params)

    const result = await this.validate(ctx.data)
    if (result.issues) {
      throw new E_ACTION_VALIDATION_FAILED([`${this.resource}/${this.name}`], {
        cause: result.issues,
      })
    }

    ctx.fillData(result.value)
    const returned = await this.#handler(ctx)

    if (returned === undefined) {
      return { kind: 'success', status: 200 }
    }

    return returned[TO_RESPONSE]()
  }

  /**
   * Runs the action and returns its protocol response.
   *
   * Schema and handler rejections return an error response with status `422`.
   * Unexpected errors continue to throw. `execute` remains for callers that
   * need the exception behavior.
   */
  async attempt(
    ctx: RequestContext<'action', Params, StandardSchemaV1.InferOutput<Schema>>
  ): Promise<ValidActionResponse> {
    try {
      return await this.execute(ctx)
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
