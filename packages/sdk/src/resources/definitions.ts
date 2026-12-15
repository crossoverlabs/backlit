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
import type { Handler } from '@usebacklit/foundation/types'
import type { BacklitResponse, ErrorResponse, ZoneNode } from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }
import debug from '../debug.ts'
import type {
  ActionHandler,
  ArgValues,
  ContentHandler,
  HandlerContext,
  ViewResult,
} from '../types/resources.ts'

/**
 * The header in which the client sends the ID of the zone node that it
 * refreshes
 */
const ZONE_ID_HEADER = 'x-backlit-zone-id'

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
// beacon-allow server/code-style.md: T-069 settles the three definitions in one module, `definitions.ts`, next to each other, so that each reads as one part of a resource.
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
    return this.#run(this.#handler, ctx)
  }

  /**
   * Gives the view as a plain handler, with the handler, the params and the
   * public flag that the view has now. `Resource.findView` gives it to the
   * core, so a later `.use()` or `.public()` changes only the next one.
   *
   * @example
   * ```ts
   * const handler = show.toJSON()
   * const response = await handler.call(ctx, undefined)
   * ```
   */
  toJSON(): Handler<Params> {
    const handler = this.#handler
    return Object.freeze({
      isPublic: this.isPublic,
      params: this.params,
      call: (ctx: HandlerContext<Params>) => this.#run(handler, ctx),
    })
  }

  /**
   * Runs the handler, and gives its content in a `success` response, or the
   * Backlit response that it returns.
   */
  async #run(
    handler: ContentHandler<Params> | undefined,
    ctx: HandlerContext<Params>
  ): Promise<BacklitResponse> {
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
// beacon-allow server/code-style.md: T-069 settles the three definitions in one module, `definitions.ts`, next to each other, so that each reads as one part of a resource.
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
    return this.#run(this.#handler, ctx)
  }

  /**
   * Gives the zone as a plain handler, with the handler, the params and the
   * public flag that the zone has now. `Resource.findZone` gives it to the
   * core, so a later `.use()` or `.public()` changes only the next one.
   *
   * @example
   * ```ts
   * const handler = payments.toJSON()
   * const response = await handler.call(ctx, undefined)
   * ```
   */
  toJSON(): Handler<Params> {
    const handler = this.#handler
    return Object.freeze({
      isPublic: this.isPublic,
      params: this.params,
      call: (ctx: HandlerContext<Params>) => this.#run(handler, ctx),
    })
  }

  /**
   * Runs the handler, and gives a `success` response that holds the zone
   * node, or the Backlit response that the handler returns.
   */
  async #run(
    handler: ContentHandler<Params> | undefined,
    ctx: HandlerContext<Params>
  ): Promise<BacklitResponse> {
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

/**
 * A named operation of a resource that changes something, such as `approve`.
 * `Resource.action` makes it, and `.use()` gives it its handler.
 *
 * With a Standard Schema, the action checks the input before its handler. An
 * input that fails gives an `error` response with status `422` and the
 * messages of each field. The handler returns a Backlit response of `ctx`, or
 * nothing for `success`.
 *
 * @example
 * ```ts
 * const approve = invoices.action('approve', ['id'], z.object({ note: z.string() }))
 *
 * approve.use(async (ctx, input) => {
 *   await Invoice.approve(ctx.params.id, input.note)
 *   return ctx.refresh()
 * })
 * ```
 */
// beacon-allow server/code-style.md: T-069 settles the three definitions in one module, `definitions.ts`, next to each other, so that each reads as one part of a resource.
export class ActionDefinition<
  Params extends readonly string[] = readonly string[],
  Input = unknown,
> implements Handler<Params> {
  /**
   * The name of the resource of the action.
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
   * The names of the params of the action, in their order. Each param is
   * required.
   *
   * @example
   * ```ts
   * const [idParam] = approve.params
   * ```
   */
  readonly params: Params

  /**
   * Whether the action runs with no user. An action is private until
   * `.public()`.
   *
   * @example
   * ```ts
   * const needsUser = !approve.isPublic
   * ```
   */
  isPublic = false

  /**
   * The schema that checks the input, when the action declares one
   */
  #schema: StandardSchemaV1<unknown, Input> | undefined

  /**
   * The handler of the action, which `.use()` gives
   */
  #handler: ActionHandler<Params, Input> | undefined

  /**
   * @param resource - The name of the resource of the action
   * @param name - The name of the action in its resource
   * @param params - The names of the params of the action, in their order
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
   * Gives the action its handler. A second call replaces the handler.
   *
   * @param handler - Changes data, and gives a Backlit response of `ctx`, or
   *   nothing for `success`
   *
   * @example
   * ```ts
   * approve.use(async (ctx, input) => {
   *   await Invoice.approve(ctx.params.id, input.note)
   *   return ctx.refresh()
   * })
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
   * Marks the action public, so that it runs with no user.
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
   * Checks the input with the schema, runs the handler, and gives its
   * Backlit response, or `success` when it returns nothing. An input that
   * fails the schema gives an `error` response with status `422`, and the
   * handler does not run. The core calls it. It throws `RuntimeException`
   * when the action has no handler.
   *
   * @param ctx - The context of the call
   * @param body - The input of the action, such as the body of an HTTP
   *   request
   *
   * @example
   * ```ts
   * const response = await approve.call(ctx, { note: 'Paid' })
   * ```
   */
  async call(ctx: HandlerContext<Params>, body: unknown): Promise<BacklitResponse> {
    return this.#run(this.#handler, ctx, body)
  }

  /**
   * Gives the action as a plain handler, with the handler, the params and
   * the public flag that the action has now. `Resource.findAction` gives it
   * to the core, so a later `.use()` or `.public()` changes only the next
   * one.
   *
   * @example
   * ```ts
   * const handler = approve.toJSON()
   * const response = await handler.call(ctx, { note: 'Paid' })
   * ```
   */
  toJSON(): Handler<Params> {
    const handler = this.#handler
    return Object.freeze({
      isPublic: this.isPublic,
      params: this.params,
      call: (ctx: HandlerContext<Params>, body: unknown) => this.#run(handler, ctx, body),
    })
  }

  /**
   * Checks the input with the schema, runs the handler, and gives its
   * Backlit response, or `success` when it returns nothing.
   */
  async #run(
    handler: ActionHandler<Params, Input> | undefined,
    ctx: HandlerContext<Params>,
    body: unknown
  ): Promise<BacklitResponse> {
    /**
     * An action with no handler is a mistake of the developer
     */
    if (handler === undefined) {
      throw new RuntimeException(
        `The action "${this.resource}.${this.name}" has no handler. Give it one with ".use()"`
      )
    }

    /**
     * With no schema, the handler gets the input as the client sent it
     */
    if (this.#schema === undefined) {
      debug(
        'action "%s.%s" has no schema, its handler gets the input as the client sent it',
        this.resource,
        this.name
      )
      return this.#responseOf(await handler(ctx, body as Input), ctx)
    }

    const result = await this.#schema['~standard'].validate(body)

    /**
     * An input that fails the schema stops the action
     */
    if (result.issues !== undefined) {
      debug(
        'action "%s.%s" refuses its input, %d issues',
        this.resource,
        this.name,
        result.issues.length
      )
      return this.#invalidInput(result.issues)
    }

    return this.#responseOf(await handler(ctx, result.value), ctx)
  }

  /**
   * The Backlit response that the handler returns, or `success` when it
   * returns nothing.
   */
  #responseOf(response: BacklitResponse | undefined, ctx: HandlerContext<Params>): BacklitResponse {
    if (response === undefined) {
      debug('action "%s.%s" gives success, its handler returned nothing', this.resource, this.name)
      return ctx.success()
    }

    return response
  }

  /**
   * The `error` response with status `422`, with the messages of each field
   * keyed by its path, such as `lines.0.amount`. An issue with no path is
   * about the whole input, and its key is `''`.
   */
  #invalidInput(issues: ReadonlyArray<StandardSchemaV1.Issue>): ErrorResponse {
    const fields: Record<string, string[]> = {}
    issues.forEach((issue) => {
      const segments = (issue.path ?? []).map((segment) =>
        typeof segment === 'object' ? String(segment.key) : String(segment)
      )
      const key = segments.join('.')
      const messages = fields[key] ?? []
      messages.push(issue.message)
      fields[key] = messages
    })
    return { backlit: packageJson.version, type: 'error', status: 422, fields }
  }
}
