/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { RuntimeException } from '@poppinss/exception'
import type { Context } from '@usebacklit/foundation'
import type { RawStateRecord, ViewResponse } from '@usebacklit/protocol'

import './responses.ts'
import debug from '../debug.ts'
import type { ViewContext, ViewHandler } from '../types/resources.ts'
import type { StateDefinitionContract, StateDefinitions } from '../types/state.ts'
import { handlerResultSerializer } from './handler_result_serializer.ts'

/**
 * Define a screen such as `index` or `show` with `Resource.view`. Register the
 * handler with `.use()`.
 *
 * Return block builders (or `[]`) or `ctx.redirect(...)`. Throw errors with
 * `ctx.notFound(...)`, `ctx.fail(...)`, or a custom self-handled exception.
 *
 * @example
 * ```ts
 * const show = invoices.view('show', ['id']).use(async (ctx) => {
 *   const invoice = await Invoice.find(ctx.params.id)
 *   if (!invoice) {
 *     ctx.notFound('Invoice not found')
 *   }
 *   return blocks.callout(invoice.number)
 * })
 * ```
 */
export class ViewDefinition<
  Params extends readonly string[] = readonly string[],
  State extends StateDefinitions = Record<never, never>,
> {
  /**
   * Resource name.
   *
   * @example
   * ```ts
   * const resourceName = show.resource
   * ```
   */
  readonly resource: string

  /**
   * The name of the view in its resource.
   *
   * @example
   * ```ts
   * const viewName = show.name
   * ```
   */
  readonly name: string

  /**
   * Required path parameters in declaration order.
   *
   * @example
   * ```ts
   * const [idParam] = show.params
   * ```
   */
  readonly params: Params

  /**
   * Whether guests can access the view. Call `.public()` to allow guests.
   *
   * @example
   * ```ts
   * const isPrivate = !show.isPublic
   * ```
   */
  isPublic = false

  /**
   * Handler registered with `.use()`.
   */
  #handler: ViewHandler<Params, State> | undefined

  /**
   * State entry parsers registered with `.state()`, snapshotted in declaration order.
   */
  #stateDefinitions: [string, StateDefinitionContract][] | undefined

  /**
   * @param resource - Resource name
   * @param name - The name of the view in its resource
   * @param params - Required path parameters in declaration order
   *
   * @example
   * ```ts
   * const show = new ViewDefinition('invoices', 'show', ['id'] as const)
   * ```
   */
  constructor(resource: string, name: string, params: Params) {
    this.resource = resource
    this.name = name
    this.params = params
  }

  /**
   * Declare typed URL state entries for this view, replacing any previous
   * state definitions. Before invoking the handler, each entry’s `parse`
   * method runs against the raw value from `ctx.state` and narrows `ctx.state`
   * to the parsed result.
   *
   * @param definitions - Map of state keys to `StateDefinitionContract` parsers
   *
   * @example
   * ```ts
   * const index = invoices
   *   .view('index')
   *   .state({
   *     page: { parse: (raw) => (typeof raw === 'string' ? Number(raw) : 1) },
   *   })
   *   .use((ctx) => blocks.callout(`Page ${ctx.state.page}`))
   * ```
   */
  state<const Definitions extends StateDefinitions>(
    definitions: Definitions
  ): ViewDefinition<Params, Definitions> {
    if (this.#stateDefinitions !== undefined) {
      debug('view "%s.%s" replaces its state definitions', this.resource, this.name)
    }
    const entries = Object.entries(definitions)
    this.#stateDefinitions = entries
    if (debug.enabled) {
      debug(
        'view "%s.%s" registers state keys %O',
        this.resource,
        this.name,
        entries.map(([key]) => key)
      )
    }
    return this as unknown as ViewDefinition<Params, Definitions>
  }

  /**
   * Register the view handler, replacing any previous handler.
   *
   * @param handler - Returns view content or a redirect response
   *
   * @example
   * ```ts
   * const show = invoices
   *   .view('show', ['id'])
   *   .use(async (ctx) => blocks.callout(`Invoice ${ctx.params.id}`))
   * ```
   */
  use(handler: ViewHandler<Params, State>): this {
    if (this.#handler !== undefined) {
      debug('view "%s.%s" replaces its handler', this.resource, this.name)
    }
    this.#handler = handler
    return this
  }

  /**
   * Allow guests to open the view.
   *
   * @example
   * ```ts
   * invoices.view('pricing').public().use(() => blocks.callout('Pricing'))
   * ```
   */
  public(): this {
    debug('view "%s.%s" is public', this.resource, this.name)
    this.isPublic = true
    return this
  }

  /**
   * Parse declared state entries from the raw URL state into a null-prototype
   * record. Returns an empty null-prototype object when no state is declared.
   */
  #parseState(rawState: RawStateRecord | undefined): Record<string, unknown> {
    const parsedState = Object.create(null) as Record<string, unknown>

    /**
     * Skip parsing when the view declares no state definitions.
     */
    if (this.#stateDefinitions === undefined || this.#stateDefinitions.length === 0) {
      return parsedState
    }

    debug(
      'parsing %d state key(s) for view "%s.%s"',
      this.#stateDefinitions.length,
      this.resource,
      this.name
    )

    this.#stateDefinitions.forEach(([key, definition]) => {
      const hasRawKey = rawState !== undefined && Object.hasOwn(rawState, key)
      const rawValue = hasRawKey ? rawState[key] : undefined
      parsedState[key] = definition.parse(rawValue)
    })

    return parsedState
  }

  /**
   * Parse any declared `.state(...)` definitions onto `ctx.state`, run the
   * view handler, and normalize its return value into a `ViewResponse`. Throw
   * `RuntimeException` if no handler is registered or if the handler returns a
   * disallowed response type.
   *
   * @param ctx - The `Context` for this view, including its arguments and named parameters
   *
   * @example
   * ```ts
   * const response = await show.execute(ctx)
   * ```
   */
  async execute(ctx: ViewContext<Params, State>): Promise<ViewResponse> {
    const handler = this.#handler

    /**
     * A view needs a handler before it can run.
     */
    if (handler === undefined) {
      throw new RuntimeException(
        `The view "${this.resource}.${this.name}" has no handler. Register a handler with .use()`
      )
    }

    const baseCtx = ctx as unknown as Context
    const parsedState = this.#parseState(baseCtx.state)
    ;(baseCtx as unknown as { state: Record<string, unknown> }).state = parsedState

    const handlerResult = await handler(ctx)
    return handlerResultSerializer.toViewResponse(baseCtx, handlerResult)
  }
}
