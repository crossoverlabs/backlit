/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { RuntimeException } from '@poppinss/exception'
import type { BacklitResponse } from '@usebacklit/protocol'

import './responses.ts'
import debug from '../debug.ts'
import type { ContentHandler, HandlerContext, ContentHandlerResult } from '../types/resources.ts'
import { ZoneResponseAbort } from './zone_response_abort.ts'

/**
 * Define a screen such as `index` or `show` with `Resource.view`. Register the
 * handler with `.use()`.
 *
 * The SDK wraps a block builder or list of block builders in a success
 * response. A handler can also return a Backlit response directly, such as
 * `ctx.notFound()`.
 *
 * @example
 * ```ts
 * const show = invoices.view('show', ['id']).use(async (ctx) => {
 *   const invoice = await Invoice.find(ctx.params.id)
 *   if (!invoice) {
 *     return ctx.notFound('Invoice not found')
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
  #handler: ContentHandler<Params> | undefined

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
   * @param handler - Returns view content or a Backlit response
   *
   * @example
   * ```ts
   * const show = invoices
   *   .view('show', ['id'])
   *   .use(async (ctx) => blocks.callout(`Invoice ${ctx.params.id}`))
   * ```
   */
  use(handler: ContentHandler<Params>): this {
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
   * Run the view handler. Wrap content in a success response, pass through an
   * explicit Backlit response, and bubble non-success responses from embedded
   * zones. Throw `RuntimeException` if no handler is registered.
   *
   * @param ctx - The `Context` for this view, including its arguments and named parameters
   *
   * @example
   * ```ts
   * const response = await show.execute(ctx)
   * ```
   */
  async execute(ctx: HandlerContext<Params>): Promise<BacklitResponse> {
    const handler = this.#handler

    /**
     * A view needs a handler before it can run.
     */
    if (handler === undefined) {
      throw new RuntimeException(
        `The view "${this.resource}.${this.name}" has no handler. Register a handler with .use()`
      )
    }

    try {
      const result: ContentHandlerResult = await handler(ctx)

      /**
       * Forward explicit Backlit responses unchanged.
       */
      const isResponse =
        typeof result === 'object' &&
        result !== null &&
        !Array.isArray(result) &&
        'backlit' in result
      if (isResponse) {
        debug('view "%s.%s" returned the handler’s response unchanged', this.resource, this.name)
        return result
      }

      const response = await ctx.success(result)
      debug('view "%s.%s" wrapped the view content in a success response', this.resource, this.name)
      return response
    } catch (error: unknown) {
      /**
       * Return a non-success response bubbled up from an embedded zone.
       */
      if (error instanceof ZoneResponseAbort) {
        debug(
          'view "%s.%s" returned bubbled %s response (status %d) from embedded zone',
          this.resource,
          this.name,
          error.response.type,
          error.response.status
        )
        return error.response
      }
      throw error
    }
  }
}
