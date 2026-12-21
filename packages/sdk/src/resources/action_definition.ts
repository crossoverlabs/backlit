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
import type { BacklitResponse, ErrorResponse } from '@usebacklit/protocol'

import './responses.ts'
import packageJson from '../../package.json' with { type: 'json' }
import debug from '../debug.ts'
import type { ActionHandler, HandlerContext } from '../types/resources.ts'

/**
 * Declare an action with `Resource.action` and register its handler with
 * `.use()`. For example, an invoice resource can have an `approve` action.
 *
 * If you supply a Standard Schema, the SDK validates the input before
 * running the handler. Invalid input returns 422 with messages grouped by
 * field. A handler can return a Backlit response or omit the return value
 * to signal success.
 *
 * @example
 * ```ts
 * const approve = invoices
 *   .action('approve', ['id'], z.object({ note: z.string() }))
 *   .use(async (ctx, input) => {
 *     await Invoice.approve(ctx.params.id, input.note)
 *     return ctx.refresh()
 *   })
 * ```
 */
export class ActionDefinition<
  Params extends readonly string[] = readonly string[],
  Input = unknown,
> {
  /**
   * The resource name.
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
   * Required path parameters in declaration order.
   *
   * @example
   * ```ts
   * const [idParam] = approve.params
   * ```
   */
  readonly params: Params

  /**
   * Whether guests can run the action. Call `.public()` to allow guests.
   *
   * @example
   * ```ts
   * const isPrivate = !approve.isPublic
   * ```
   */
  isPublic = false

  /**
   * Optional schema for validating action input.
   */
  #schema: StandardSchemaV1<unknown, Input> | undefined

  /**
   * Handler registered with `.use()`.
   */
  #handler: ActionHandler<Params, Input> | undefined

  /**
   * @param resource - The resource name
   * @param name - The name of the action in its resource
   * @param params - Required path parameters in declaration order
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
   * Register the action handler, replacing any previous handler.
   *
   * @param handler - Function that performs the action and optionally returns a response
   *
   * @example
   * ```ts
   * const approve = invoices
   *   .action('approve', ['id'], z.object({ note: z.string() }))
   *   .use(async (ctx, input) => {
   *     await Invoice.approve(ctx.params.id, input.note)
   *     return ctx.refresh()
   *   })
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
   * Allow guests to run the action.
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
   * Validate the input if the action has a schema. Return 422 for invalid
   * input without calling the handler. Otherwise, return the handler’s
   * response or a success response if it returns nothing. An action without
   * a handler throws `RuntimeException`.
   *
   * @param ctx - The `Context` for this action, including its arguments and named parameters
   * @param rawInput - The input of the action, such as the body of an HTTP
   *   request
   *
   * @example
   * ```ts
   * const response = await approve.execute(ctx, { note: 'Paid' })
   * ```
   */
  async execute(ctx: HandlerContext<Params>, rawInput: unknown): Promise<BacklitResponse> {
    const handler = this.#handler

    /**
     * Reject an incomplete action definition before validating input.
     */
    if (handler === undefined) {
      throw new RuntimeException(
        `The action "${this.resource}.${this.name}" has no handler. Register a handler with .use()`
      )
    }

    /**
     * Without a schema, pass the original input to the handler.
     */
    if (this.#schema === undefined) {
      debug('passing unvalidated input to action "%s.%s" (no schema)', this.resource, this.name)
      return this.#defaultToSuccess(await handler(ctx, rawInput as Input), ctx)
    }

    const result = await this.#schema['~standard'].validate(rawInput)

    /**
     * Only pass validated input to the handler.
     */
    if (result.issues !== undefined) {
      debug(
        'action "%s.%s" failed validation (issue count: %d)',
        this.resource,
        this.name,
        result.issues.length
      )
      return this.#createValidationError(result.issues)
    }

    return this.#defaultToSuccess(await handler(ctx, result.value), ctx)
  }

  /**
   * Use a success response when the handler returns nothing.
   */
  async #defaultToSuccess(
    response: BacklitResponse | void,
    ctx: HandlerContext<Params>
  ): Promise<BacklitResponse> {
    /**
     * The handler completed without an explicit response.
     */
    if (response === undefined) {
      debug('action "%s.%s" returned nothing, defaulting to success', this.resource, this.name)
      return ctx.success()
    }

    return response
  }

  /**
   * Group validation messages by field path, such as `lines.0.amount`. Use
   * the empty string for errors that apply to the entire input.
   */
  #createValidationError(issues: ReadonlyArray<StandardSchemaV1.Issue>): ErrorResponse {
    const grouped = new Map<string, string[]>()
    issues.forEach((issue) => {
      const segments = (issue.path ?? []).map((segment) =>
        typeof segment === 'object' ? String(segment.key) : String(segment)
      )
      const fieldPath = segments.join('.')
      const messages = grouped.get(fieldPath) ?? []
      messages.push(issue.message)
      grouped.set(fieldPath, messages)
    })
    return {
      backlit: packageJson.version,
      type: 'error',
      status: 422,
      fields: Object.fromEntries(grouped),
    }
  }
}
