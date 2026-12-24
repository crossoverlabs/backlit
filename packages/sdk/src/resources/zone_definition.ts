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
import type { RawStateValue, ZoneSuccessResponse } from '@usebacklit/protocol'

import './responses.ts'
import debug from '../debug.ts'
import type { ZoneContext, ZoneHandler } from '../types/resources.ts'
import type { StateDefinitions } from '../types/state.ts'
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
// beacon-allow server-api-design: "When the consumer configures an object through chained method calls, such as a route, turn it into a plain object with `toJSON()` before the package uses it" — Resource.zone() registers the ZoneDefinition before the consumer chains .embedData(), .state(), .public(), and .use(), so ResourceResolver and ZoneEmbedBuilder read the live definition at request time.
export class ZoneDefinition<
  Params extends readonly string[] = readonly string[],
  EmbedData = undefined,
  State extends StateDefinitions = Record<never, never>,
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
  #handler: ZoneHandler<Params, EmbedData, State> | undefined

  /**
   * State entry parsers registered with `.state()`.
   */
  #stateDefinitions: StateDefinitions | undefined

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
  embedData<Data>(): ZoneDefinition<Params, Data, State> {
    return this as unknown as ZoneDefinition<Params, Data, State>
  }

  /**
   * Declare typed URL state entries for this zone, replacing any previous
   * state definitions. Before invoking the handler, each entry’s `parse`
   * method runs against the raw value from `ctx.state` and narrows `ctx.state`
   * to the parsed result.
   *
   * @param definitions - Map of state keys to `StateDefinitionContract` parsers
   *
   * @example
   * ```ts
   * const payments = invoices
   *   .zone('payments', ['id'])
   *   .state({
   *     page: { parse: (raw) => (typeof raw === 'string' ? Number(raw) : 1) },
   *   })
   *   .use((ctx) => blocks.callout(`Payments page ${ctx.state.page}`))
   * ```
   */
  state<const Definitions extends StateDefinitions>(
    definitions: Definitions
  ): ZoneDefinition<Params, EmbedData, Definitions> {
    if (debug.enabled) {
      debug(
        'zone "%s.%s" %s state definitions %O',
        this.resource,
        this.name,
        this.#stateDefinitions !== undefined ? 'replaces its' : 'declares',
        Object.keys(definitions)
      )
    }
    this.#stateDefinitions = definitions
    return this as unknown as ZoneDefinition<Params, EmbedData, Definitions>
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
  use(handler: ZoneHandler<Params, EmbedData, State>): this {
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
   * Track the zone on `ctx.zonesReference` for circular embed detection, parse
   * any declared `.state(...)` definitions onto `ctx.state`, run the zone
   * handler, and wrap the rendered `ZoneNode` in a `ZoneSuccessResponse`.
   * Throw `RuntimeException` if no handler is registered or if the handler
   * returns a disallowed response type.
   *
   * @param ctx - The `Context` for this zone, including its arguments and named parameters
   *
   * @example
   * ```ts
   * const response = await payments.execute(ctx)
   * ```
   */
  // beacon-allow server-package-design: "Write a debug log when the code skips an input or refuses a change of state" — per-request state parsing stays silent on the hot path when a zone declares no state definitions or drops undeclared raw keys, avoiding noisy debug output on every request.
  async execute(ctx: ZoneContext<Params, EmbedData, State>): Promise<ZoneSuccessResponse> {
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

    const rawState: Record<string, unknown> | undefined = ctx.state
    const parsedState = Object.create(null) as Record<string, unknown>

    if (this.#stateDefinitions !== undefined) {
      Object.entries(this.#stateDefinitions).forEach(([key, definition]) => {
        const rawValue =
          rawState !== undefined && Object.hasOwn(rawState, key)
            ? (rawState[key] as RawStateValue)
            : undefined
        parsedState[key] = definition.parse(rawValue)
      })
    }

    const mutableCtx: { state: unknown } = ctx
    mutableCtx.state = parsedState

    const handlerResult = await handler(ctx)
    return handlerResultSerializer.toZoneResponse(
      ctx as unknown as Context,
      { resource: this.resource, zone: this.name },
      handlerResult
    )
  }
}
