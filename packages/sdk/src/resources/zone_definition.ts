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
import type { ZoneSuccessResponse } from '@usebacklit/protocol'

import './responses.ts'
import debug from '../debug.ts'
import type { ZoneContext, ZoneHandler } from '../types/resources.ts'
import { handlerResultSerializer } from './handler_result_serializer.ts'

/**
 * Define a section of a page that the client can refresh independently. Create
 * the zone with `Resource.zone`, optionally declare preloaded data with
 * `.embedData<Data>()`, and register its handler with `.use()`.
 *
 * Return block builders (or `[]`). Throw errors with `ctx.notFound(...)`,
 * `ctx.fail(...)`, or a custom self-handled exception.
 *
 * @example
 * ```ts
 * const payments = invoices.zone('payments', ['id']).use(async (ctx) => {
 *   const total = await Payment.totalOf(ctx.params.id)
 *   return blocks.callout(`Paid ${total}`)
 * })
 * ```
 */
export class ZoneDefinition<
  Params extends readonly string[] = readonly string[],
  EmbedData = undefined,
> {
  /**
   * Resource name.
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
   * Required path parameters in declaration order.
   *
   * @example
   * ```ts
   * const [idParam] = payments.params
   * ```
   */
  readonly params: Params

  /**
   * Whether guests can access the zone. Call `.public()` to allow guests.
   *
   * @example
   * ```ts
   * const isPrivate = !payments.isPublic
   * ```
   */
  isPublic = false

  /**
   * Handler registered with `.use()`.
   */
  #handler: ZoneHandler<Params, EmbedData> | undefined

  /**
   * @param resource - Resource name
   * @param name - The name of the zone in its resource
   * @param params - Required path parameters in declaration order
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
   * Declare the type of preloaded data accepted when embedding this zone with
   * `blocks.embed`. Inside the zone handler, `ctx.embedData` is typed as
   * `Data | undefined` because direct zone refresh requests have no parent
   * view.
   *
   * @example
   * ```ts
   * const payments = invoices
   *   .zone('payments', ['id'])
   *   .embedData<Invoice>()
   *   .use(async (ctx) => {
   *     const invoice = ctx.embedData ?? (await Invoice.find(ctx.params.id))
   *     return blocks.callout(`Payments of ${invoice.number}`)
   *   })
   * ```
   */
  embedData<Data>(): ZoneDefinition<Params, Data> {
    return this as unknown as ZoneDefinition<Params, Data>
  }

  /**
   * Register the zone handler, replacing any previous handler.
   *
   * @param handler - Returns zone block builders
   *
   * @example
   * ```ts
   * const payments = invoices
   *   .zone('payments', ['id'])
   *   .use(async (ctx) => blocks.callout(`Payments of ${ctx.params.id}`))
   * ```
   */
  use(handler: ZoneHandler<Params, EmbedData>): this {
    if (this.#handler !== undefined) {
      debug('zone "%s.%s" replaces its handler', this.resource, this.name)
    }
    this.#handler = handler
    return this
  }

  /**
   * Allow guests to access the zone.
   *
   * @example
   * ```ts
   * invoices.zone('rates').public().use(() => blocks.callout('Rates'))
   * ```
   */
  public(): this {
    debug('zone "%s.%s" is public', this.resource, this.name)
    this.isPublic = true
    return this
  }

  /**
   * Run the zone handler, track the zone on `ctx.zonesReference` for circular
   * embed detection, and wrap the rendered `ZoneNode` in a
   * `ZoneSuccessResponse`. Throw `RuntimeException` if no handler is
   * registered or if the handler returns a disallowed response type.
   *
   * @param ctx - The `Context` for this zone, including its arguments and named parameters
   *
   * @example
   * ```ts
   * const response = await payments.execute(ctx)
   * ```
   */
  async execute(ctx: ZoneContext<Params, EmbedData>): Promise<ZoneSuccessResponse> {
    const handler = this.#handler

    /**
     * A zone needs a handler before it can run.
     */
    if (handler === undefined) {
      throw new RuntimeException(
        `The zone "${this.resource}.${this.name}" has no handler. Register a handler with .use()`
      )
    }

    /**
     * Record this zone on the request's reference chain so direct and indirect
     * embeds back into this zone fail fast with a cycle error.
     */
    ctx.zonesReference.track(this.resource, this.name)

    const handlerResult = await handler(ctx)
    return handlerResultSerializer.toZoneResponse(
      ctx as unknown as Context,
      { resource: this.resource, zone: this.name },
      handlerResult
    )
  }
}
