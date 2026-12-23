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
import type { ViewResponse } from '@usebacklit/protocol'

import './responses.ts'
import debug from '../debug.ts'
import type { ViewContext, ViewHandler } from '../types/resources.ts'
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
export class ViewDefinition<Params extends readonly string[] = readonly string[]> {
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
  #handler: ViewHandler<Params> | undefined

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
  use(handler: ViewHandler<Params>): this {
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
   * Run the view handler and normalize its return value into a `ViewResponse`.
   * Throw `RuntimeException` if no handler is registered or if the handler
   * returns a disallowed response type.
   *
   * @param ctx - The `Context` for this view, including its arguments and named parameters
   *
   * @example
   * ```ts
   * const response = await show.execute(ctx)
   * ```
   */
  async execute(ctx: ViewContext<Params>): Promise<ViewResponse> {
    const handler = this.#handler

    /**
     * A view needs a handler before it can run.
     */
    if (handler === undefined) {
      throw new RuntimeException(
        `The view "${this.resource}.${this.name}" has no handler. Register a handler with .use()`
      )
    }

    const handlerResult = await handler(ctx)
    return handlerResultSerializer.toViewResponse(ctx as unknown as Context, handlerResult)
  }
}
