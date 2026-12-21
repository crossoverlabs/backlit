/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { RuntimeException } from '@poppinss/exception'
import type { BacklitResponse, Block, ZoneNode } from '@usebacklit/protocol'

import './responses.ts'
import packageJson from '../../package.json' with { type: 'json' }
import { ZONE_ID_HEADER } from '../constants.ts'
import debug from '../debug.ts'
import { TO_NODE } from '../symbols.ts'
import type {
  ArgValues,
  ContentHandler,
  HandlerContext,
  ContentHandlerResult,
} from '../types/resources.ts'

/**
 * Define a section of a page that the client can refresh independently. Create
 * the zone with `Resource.zone` and register its handler with `.use()`.
 *
 * When a refresh returns content, wrap it in a zone node. Use the ID in
 * `x-backlit-zone-id` if present and nonempty, or derive the ID from the zone’s
 * arguments.
 *
 * @example
 * ```ts
 * const payments = invoices.zone('payments', ['id']).use(async (ctx) => {
 *   const total = await Payment.totalOf(ctx.params.id)
 *   return blocks.callout(`Paid ${total}`)
 * })
 * ```
 */
export class ZoneDefinition<Params extends readonly string[] = readonly string[]> {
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
  #handler: ContentHandler<Params> | undefined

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
   * Register the zone handler, replacing any previous handler.
   *
   * @param handler - Returns zone content or a Backlit response
   *
   * @example
   * ```ts
   * const payments = invoices
   *   .zone('payments', ['id'])
   *   .use(async (ctx) => blocks.callout(`Payments of ${ctx.params.id}`))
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
   * Build the default zone ID by joining the resource name, zone name and
   * arguments with underscores.
   *
   * @param args - Zone arguments in parameter order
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
   * Run the zone handler. Wrap content in a zone node and return it in a
   * success response. Pass through explicit Backlit responses unchanged. Throw
   * `RuntimeException` if no handler is registered.
   *
   * @param ctx - The `Context` for this zone, including its arguments and named parameters
   *
   * @example
   * ```ts
   * const response = await payments.execute(ctx)
   * ```
   */
  async execute(ctx: HandlerContext<Params>): Promise<BacklitResponse> {
    const handler = this.#handler

    /**
     * A zone needs a handler before it can run.
     */
    if (handler === undefined) {
      throw new RuntimeException(
        `The zone "${this.resource}.${this.name}" has no handler. Register a handler with .use()`
      )
    }

    const result: ContentHandlerResult = await handler(ctx)

    /**
     * Forward explicit Backlit responses unchanged.
     */
    const isResponse =
      typeof result === 'object' && result !== null && !Array.isArray(result) && 'backlit' in result
    if (isResponse) {
      debug('zone "%s.%s" returned the handler’s response unchanged', this.resource, this.name)
      return result
    }

    debug('zone "%s.%s" wrapped the zone node in a success response', this.resource, this.name)
    const builders = Array.isArray(result) ? result : [result]
    const content: Block[] = []
    for (const builder of builders) {
      content.push(await builder[TO_NODE](ctx))
    }

    const zoneNode: ZoneNode = {
      kind: 'zone',
      id: this.#resolveZoneId(ctx),
      address: { resource: this.resource, zone: this.name, args: [...ctx.args] },
      slots: { content },
    }
    return {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [zoneNode],
    }
  }

  /**
   * Use the zone ID from the request header. If the header is missing or
   * empty, derive the ID from the arguments.
   */
  #resolveZoneId(ctx: HandlerContext<Params>): string {
    const requestedZoneId = ctx.http?.headers.get(ZONE_ID_HEADER)
    const hasRequestedZoneId =
      requestedZoneId !== undefined && requestedZoneId !== null && requestedZoneId !== ''

    /**
     * Keep the same node ID when the client refreshes a zone.
     */
    if (hasRequestedZoneId) {
      debug('zone "%s.%s" uses the requested zone ID', this.resource, this.name)
      return requestedZoneId
    }

    debug('zone "%s.%s" uses its default ID', this.resource, this.name)
    return this.defaultIdFor(ctx.args)
  }
}
