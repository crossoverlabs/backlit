/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { RuntimeException } from '@poppinss/exception'
import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { Handler } from '@usebacklit/foundation/types'
import type { BacklitResponse, ErrorResponse } from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }
import debug from '../debug.ts'
import type { ActionHandler, HandlerContext } from '../types/resources.ts'

/**
 * A named operation of a resource that changes something, such as `approve`.
 * `Resource.action` makes it, and `.use()` gives it its handler.
 *
 * With a Standard Schema, the action checks the input before its handler. An
 * input that fails gives an `error` response with status `422` and the
 * messages of each field. The handler returns a Backlit response of `ctx`, or
 * nothing for `success`.
 *
 * @example
 * ```ts
 * const approve = invoices.action('approve', ['id'], z.object({ note: z.string() }))
 *
 * approve.use(async (ctx, input) => {
 *   await Invoice.approve(ctx.params.id, input.note)
 *   return ctx.refresh()
 * })
 * ```
 */
export class ActionDefinition<
  Params extends readonly string[] = readonly string[],
  Input = unknown,
> implements Handler<Params> {
  /**
   * The name of the resource of the action.
   *
   * @example
   * ```ts
   * const resourceName = approve.resource
   * ```
   */
  readonly resource: string

  /**
   * The name of the action in its resource.
   *
   * @example
   * ```ts
   * const actionName = approve.name
   * ```
   */
  readonly name: string

  /**
   * The names of the params of the action, in their order. Each param is
   * required.
   *
   * @example
   * ```ts
   * const [idParam] = approve.params
   * ```
   */
  readonly params: Params

  /**
   * Whether the action runs with no user. An action is private until
   * `.public()`.
   *
   * @example
   * ```ts
   * const needsUser = !approve.isPublic
   * ```
   */
  isPublic = false

  /**
   * The schema that checks the input, when the action declares one
   */
  #schema: StandardSchemaV1<unknown, Input> | undefined

  /**
   * The handler of the action, which `.use()` gives
   */
  #handler: ActionHandler<Params, Input> | undefined

  /**
   * @param resource - The name of the resource of the action
   * @param name - The name of the action in its resource
   * @param params - The names of the params of the action, in their order
   * @param schema - The Standard Schema that checks the input
   *
   * @example
   * ```ts
   * const approve = new ActionDefinition('invoices', 'approve', ['id'] as const, schema)
   * ```
   */
  constructor(
    resource: string,
    name: string,
    params: Params,
    schema?: StandardSchemaV1<unknown, Input>
  ) {
    this.resource = resource
    this.name = name
    this.params = params
    this.#schema = schema
  }

  /**
   * Gives the action its handler. A second call replaces the handler.
   *
   * @param handler - Changes data, and gives a Backlit response of `ctx`, or
   *   nothing for `success`
   *
   * @example
   * ```ts
   * approve.use(async (ctx, input) => {
   *   await Invoice.approve(ctx.params.id, input.note)
   *   return ctx.refresh()
   * })
   * ```
   */
  use(handler: ActionHandler<Params, Input>): this {
    if (this.#handler !== undefined) {
      debug('action "%s.%s" replaces its handler', this.resource, this.name)
    }
    this.#handler = handler
    return this
  }

  /**
   * Marks the action public, so that it runs with no user.
   *
   * @example
   * ```ts
   * invoices.action('subscribe').public().use(async () => {})
   * ```
   */
  public(): this {
    debug('action "%s.%s" is public', this.resource, this.name)
    this.isPublic = true
    return this
  }

  /**
   * Checks the input with the schema, runs the handler, and gives its
   * Backlit response, or `success` when it returns nothing. An input that
   * fails the schema gives an `error` response with status `422`, and the
   * handler does not run. The core calls it. It throws `RuntimeException`
   * when the action has no handler.
   *
   * @param ctx - The context of the call
   * @param body - The input of the action, such as the body of an HTTP
   *   request
   *
   * @example
   * ```ts
   * const response = await approve.call(ctx, { note: 'Paid' })
   * ```
   */
  async call(ctx: HandlerContext<Params>, body: unknown): Promise<BacklitResponse> {
    const handler = this.#handler

    /**
     * An action with no handler is a mistake of the developer
     */
    if (handler === undefined) {
      throw new RuntimeException(
        `The action "${this.resource}.${this.name}" has no handler. Give it one with ".use()"`
      )
    }

    /**
     * With no schema, the handler gets the input as the client sent it
     */
    if (this.#schema === undefined) {
      debug(
        'action "%s.%s" has no schema, its handler gets the input as the client sent it',
        this.resource,
        this.name
      )
      return this.#responseOf(await handler(ctx, body as Input), ctx)
    }

    const result = await this.#schema['~standard'].validate(body)

    /**
     * An input that fails the schema stops the action
     */
    if (result.issues !== undefined) {
      debug(
        'action "%s.%s" refuses its input, %d issues',
        this.resource,
        this.name,
        result.issues.length
      )
      return this.#invalidInput(result.issues)
    }

    return this.#responseOf(await handler(ctx, result.value), ctx)
  }

  /**
   * The Backlit response that the handler returns, or `success` when it
   * returns nothing.
   */
  #responseOf(response: BacklitResponse | undefined, ctx: HandlerContext<Params>): BacklitResponse {
    /**
     * A handler that returns nothing gives `success`
     */
    if (response === undefined) {
      debug('action "%s.%s" gives success, its handler returned nothing', this.resource, this.name)
      return ctx.success()
    }

    return response
  }

  /**
   * The `error` response with status `422`, with the messages of each field
   * keyed by its path, such as `lines.0.amount`. An issue with no path is
   * about the whole input, and its key is `''`.
   */
  #invalidInput(issues: ReadonlyArray<StandardSchemaV1.Issue>): ErrorResponse {
    const fields: Record<string, string[]> = {}
    issues.forEach((issue) => {
      const segments = (issue.path ?? []).map((segment) =>
        typeof segment === 'object' ? String(segment.key) : String(segment)
      )
      const key = segments.join('.')
      const messages = fields[key] ?? []
      messages.push(issue.message)
      fields[key] = messages
    })
    return { backlit: packageJson.version, type: 'error', status: 422, fields }
  }
}
