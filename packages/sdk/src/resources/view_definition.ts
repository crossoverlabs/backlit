/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { RuntimeException } from '@poppinss/exception'
import type { Handler } from '@usebacklit/foundation/types'
import type { BacklitResponse } from '@usebacklit/protocol'

import debug from '../debug.ts'
import type { ContentHandler, HandlerContext, ViewResult } from '../types/resources.ts'

/**
 * A named screen of a resource, such as `index` or `show`. It reads data, and
 * gives the blocks that the client draws for that screen. `Resource.view`
 * makes it, and `.use()` gives it its handler.
 *
 * The handler returns the content of the view, one node or a list of nodes,
 * and the view wraps it in a `success` response. The handler can also return
 * a Backlit response of `ctx`, such as `ctx.notFound()`.
 *
 * @example
 * ```ts
 * const show = invoices.view('show', ['id'])
 *
 * show.use(async (ctx) => {
 *   const invoice = await Invoice.find(ctx.params.id)
 *   if (!invoice) {
 *     return ctx.notFound('Invoice not found')
 *   }
 *   return note.title(invoice.number)
 * })
 * ```
 */
export class ViewDefinition<
  Params extends readonly string[] = readonly string[],
> implements Handler<Params> {
  /**
   * The name of the resource of the view.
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
   * The names of the params of the view, in their order. Each param is
   * required.
   *
   * @example
   * ```ts
   * const [idParam] = show.params
   * ```
   */
  readonly params: Params

  /**
   * Whether the view runs with no user. A view is private until `.public()`.
   *
   * @example
   * ```ts
   * const needsUser = !show.isPublic
   * ```
   */
  isPublic = false

  /**
   * The handler of the view, which `.use()` gives
   */
  #handler: ContentHandler<Params> | undefined

  /**
   * @param resource - The name of the resource of the view
   * @param name - The name of the view in its resource
   * @param params - The names of the params of the view, in their order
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
   * Gives the view its handler. A second call replaces the handler.
   *
   * @param handler - Reads data, and gives the content of the view
   *
   * @example
   * ```ts
   * show.use(async (ctx) => note.title(`Invoice ${ctx.params.id}`))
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
   * Marks the view public, so that it runs with no user.
   *
   * @example
   * ```ts
   * invoices.view('pricing').public().use(() => note.title('Pricing'))
   * ```
   */
  public(): this {
    debug('view "%s.%s" is public', this.resource, this.name)
    this.isPublic = true
    return this
  }

  /**
   * Runs the handler, and gives its content in a `success` response, or the
   * Backlit response that it returns. The core calls it. It throws
   * `RuntimeException` when the view has no handler.
   *
   * @param ctx - The context of the call
   *
   * @example
   * ```ts
   * const response = await show.call(ctx)
   * ```
   */
  async call(ctx: HandlerContext<Params>): Promise<BacklitResponse> {
    const handler = this.#handler

    /**
     * A view with no handler is a mistake of the developer
     */
    if (handler === undefined) {
      throw new RuntimeException(
        `The view "${this.resource}.${this.name}" has no handler. Give it one with ".use()"`
      )
    }

    const result: ViewResult = await handler(ctx)

    /**
     * The handler returned a Backlit response of `ctx`
     */
    const isResponse = typeof result === 'object' && !Array.isArray(result) && 'backlit' in result
    if (isResponse) {
      debug('view "%s.%s" gives the Backlit response of its handler', this.resource, this.name)
      return result
    }

    debug('view "%s.%s" gives its content in a success response', this.resource, this.name)
    return ctx.success(result)
  }
}
