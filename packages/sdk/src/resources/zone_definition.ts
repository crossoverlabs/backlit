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
import type { BacklitResponse, ZoneNode } from '@usebacklit/protocol'

import { ZONE_ID_HEADER } from '../constants.ts'
import debug from '../debug.ts'
import type { ArgValues, ContentHandler, HandlerContext, ViewResult } from '../types/resources.ts'

/**
 * A named part of a page with its own address, so that the client refreshes
 * it alone. `Resource.zone` makes it, and `.use()` gives it its handler.
 *
 * On its own request, the zone gives a `success` response that holds its zone
 * node. The ID of the node is the header `x-backlit-zone-id` when the client
 * sends it, or the default ID of the zone for its args.
 *
 * @example
 * ```ts
 * const payments = invoices.zone('payments', ['id'])
 *
 * payments.use(async (ctx) => {
 *   const total = await Payment.totalOf(ctx.params.id)
 *   return note.title(`Paid ${total}`)
 * })
 * ```
 */
export class ZoneDefinition<
  Params extends readonly string[] = readonly string[],
> implements Handler<Params> {
  /**
   * The name of the resource of the zone.
   *
   * @example
   * ```ts
   * const resourceName = payments.resource
   * ```
   */
  readonly resource: string

  /**
   * The name of the zone in its resource.
   *
   * @example
   * ```ts
   * const zoneName = payments.name
   * ```
   */
  readonly name: string

  /**
   * The names of the params of the zone, in their order. Each param is
   * required.
   *
   * @example
   * ```ts
   * const [idParam] = payments.params
   * ```
   */
  readonly params: Params

  /**
   * Whether the zone runs with no user. A zone is private until `.public()`.
   *
   * @example
   * ```ts
   * const needsUser = !payments.isPublic
   * ```
   */
  isPublic = false

  /**
   * The handler of the zone, which `.use()` gives
   */
  #handler: ContentHandler<Params> | undefined

  /**
   * @param resource - The name of the resource of the zone
   * @param name - The name of the zone in its resource
   * @param params - The names of the params of the zone, in their order
   *
   * @example
   * ```ts
   * const payments = new ZoneDefinition('invoices', 'payments', ['id'] as const)
   * ```
   */
  constructor(resource: string, name: string, params: Params) {
    this.resource = resource
    this.name = name
    this.params = params
  }

  /**
   * Gives the zone its handler. A second call replaces the handler.
   *
   * @param handler - Reads data, and gives the content of the zone
   *
   * @example
   * ```ts
   * payments.use(async (ctx) => note.title(`Payments of ${ctx.params.id}`))
   * ```
   */
  use(handler: ContentHandler<Params>): this {
    if (this.#handler !== undefined) {
      debug('zone "%s.%s" replaces its handler', this.resource, this.name)
    }
    this.#handler = handler
    return this
  }

  /**
   * Marks the zone public, so that it runs with no user.
   *
   * @example
   * ```ts
   * invoices.zone('rates').public().use(() => note.title('Rates'))
   * ```
   */
  public(): this {
    debug('zone "%s.%s" is public', this.resource, this.name)
    this.isPublic = true
    return this
  }

  /**
   * Gives the default ID of the zone node for the values of its args: the
   * resource, the name and the args, joined with `_`.
   *
   * @param args - The values of the args of the zone, in the order of its
   *   params
   *
   * @example
   * ```ts
   * payments.defaultIdFor(['7']) // 'invoices_payments_7'
   * ```
   */
  defaultIdFor(args: ArgValues<Params>): string {
    return [this.resource, this.name, ...args].join('_')
  }

  /**
   * Runs the handler, and gives a `success` response that holds the zone
   * node, or the Backlit response that the handler returns. The core calls
   * it. It throws `RuntimeException` when the zone has no handler.
   *
   * @param ctx - The context of the call
   *
   * @example
   * ```ts
   * const response = await payments.call(ctx)
   * ```
   */
  async call(ctx: HandlerContext<Params>): Promise<BacklitResponse> {
    const handler = this.#handler

    /**
     * A zone with no handler is a mistake of the developer
     */
    if (handler === undefined) {
      throw new RuntimeException(
        `The zone "${this.resource}.${this.name}" has no handler. Give it one with ".use()"`
      )
    }

    const result: ViewResult = await handler(ctx)

    /**
     * The handler returned a Backlit response of `ctx`
     */
    const isResponse = typeof result === 'object' && !Array.isArray(result) && 'backlit' in result
    if (isResponse) {
      debug('zone "%s.%s" gives the Backlit response of its handler', this.resource, this.name)
      return result
    }

    debug('zone "%s.%s" gives its zone node in a success response', this.resource, this.name)
    const zoneNode: ZoneNode = {
      kind: 'zone',
      id: this.#idOf(ctx),
      address: { resource: this.resource, zone: this.name, args: [...ctx.args] },
      slots: { content: Array.isArray(result) ? result : [result] },
    }
    return ctx.success(zoneNode)
  }

  /**
   * The ID of the zone node of a call: the ID that the client sends, or the
   * default ID for the args of the call. An empty header finds no zone on
   * the page, so it gives the default ID too.
   */
  #idOf(ctx: HandlerContext<Params>): string {
    const clientId = ctx.http?.headers.get(ZONE_ID_HEADER)
    const hasClientId = clientId !== undefined && clientId !== null && clientId !== ''

    /**
     * The client names the node that it refreshes
     */
    if (hasClientId) {
      debug('zone "%s.%s" uses the ID that the client sends', this.resource, this.name)
      return clientId
    }

    debug('zone "%s.%s" uses its default ID', this.resource, this.name)
    return this.defaultIdFor(ctx.args)
  }
}
