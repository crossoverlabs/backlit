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
import { type Context, ValidationException } from '@usebacklit/foundation'
import type { ActionResponse } from '@usebacklit/protocol'

import './responses.ts'
import debug from '../debug.ts'
import type { ActionContext, ActionHandler } from '../types/resources.ts'
import { handlerResultSerializer } from './handler_result_serializer.ts'

/**
 * Declare an action with `Resource.action` and register its handler with
 * `.use()`. For example, an invoice resource can have an `approve` action.
 *
 * If you supply a Standard Schema, the SDK validates the input before
 * running the handler and throws a self-handled `ValidationException` (422)
 * for invalid input. A handler can return an action response or omit the
 * return value to signal empty success.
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
   * Validate the input if the action has a schema, throwing
   * `ValidationException` (422) for invalid input without calling the handler.
   * Otherwise, return the handler’s response or an empty success response if it
   * returns nothing. An action without a handler throws `RuntimeException`.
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
  async execute(ctx: ActionContext<Params>, rawInput: unknown): Promise<ActionResponse> {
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
      const handlerResult = await handler(ctx, rawInput as Input)
      return handlerResultSerializer.toActionResponse(ctx as unknown as Context, handlerResult)
    }

    const validationResult = await this.#schema['~standard'].validate(rawInput)

    /**
     * Only pass validated input to the handler.
     */
    if (validationResult.issues !== undefined) {
      debug(
        'action "%s.%s" failed validation (issue count: %d)',
        this.resource,
        this.name,
        validationResult.issues.length
      )
      throw new ValidationException(this.#groupValidationIssues(validationResult.issues))
    }

    const handlerResult = await handler(ctx, validationResult.value)
    return handlerResultSerializer.toActionResponse(ctx as unknown as Context, handlerResult)
  }

  /**
   * Group validation messages by field path, such as `lines.0.amount`. Use
   * the empty string for errors that apply to the entire input.
   */
  #groupValidationIssues(
    issues: ReadonlyArray<StandardSchemaV1.Issue>
  ): Record<string, string[]> {
    const grouped = Object.create(null) as Record<string, string[]>
    for (const issue of issues) {
      const path = issue.path
      let fieldPath = ''
      if (path !== undefined && path.length > 0) {
        fieldPath = path
          .map((segment) => (typeof segment === 'object' ? String(segment.key) : String(segment)))
          .join('.')
      }

      const existing = grouped[fieldPath]
      if (existing === undefined) {
        grouped[fieldPath] = [issue.message]
      } else {
        existing.push(issue.message)
      }
    }
    return grouped
  }
}
