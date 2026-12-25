/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'

import debug from './debug.ts'
import type {
  CreateContextOptions,
  DefectReporter,
  HandlerKind,
  HttpData,
  RawStateRecord,
  User,
  ZoneAddress,
} from './types.ts'
import { ZonesReference } from './zones_reference/main.ts'

/**
 * Own properties on `Context` that `child()` replaces or resets instead of
 * copying from the parent context.
 */
const CHILD_EXCLUDED_KEYS = new Set([
  'kind',
  'resource',
  'name',
  'args',
  'params',
  'isPublic',
  'sourceZone',
  'embedData',
  'embedId',
  'embedIds',
  'state',
  'embedStates',
  'zonesReference',
])

/**
 * A view, zone or action shares one context with its middleware. Before
 * running middleware, the integration calls `App.resolve` and sets `kind`,
 * `resource`, `name`, `args` and `isPublic`.
 *
 * @example
 * ```ts
 * const ctx = new Context({
 *   kind: 'view',
 *   resource: 'invoices',
 *   name: 'index',
 *   isPublic: resolved.isPublic,
 * })
 * ```
 *
 * Declare context properties in the middleware module that sets them. Mark a
 * property as optional if some requests can skip that middleware.
 *
 * ```ts
 * declare module '@usebacklit/sdk' {
 *   interface Context {
 *     tenant?: Tenant
 *   }
 * }
 * ```
 *
 * Use `Context.macro` for methods and `Context.getter` for getters. Declare
 * their types in the same module augmentation. A singleton getter runs once
 * per context.
 *
 * ```ts
 * import { Context } from '@usebacklit/sdk'
 *
 * declare module '@usebacklit/sdk' {
 *   interface Context {
 *     can(ability: string): boolean
 *     locale: string
 *   }
 * }
 *
 * Context.macro('can', function (this: Context, ability: string) {
 *   return policy.allows(this.user, ability)
 * })
 *
 * Context.getter(
 *   'locale',
 *   function (this: Context) {
 *     return this.http?.headers.get('accept-language') ?? 'en'
 *   },
 *   true
 * )
 * ```
 */
export class Context extends Macroable {
  /**
   * Identifies the handler as a view, zone or action.
   */
  kind: HandlerKind

  /**
   * The name of the resource that defines the view, zone or action.
   */
  resource: string

  /**
   * Name of the view, zone or action within the resource.
   */
  name: string

  /**
   * Path arguments in declaration order. Middleware can read them before the
   * handler runs.
   */
  args: string[]

  /**
   * Arguments keyed by parameter name. Middleware starts with an empty map.
   * Before running the handler, `HandlerExecutor` populates the map using the
   * handler’s parameter names. The map has no prototype, so undeclared names
   * such as `constructor` return `undefined`.
   *
   * @example
   * ```ts
   * const invoiceId = ctx.params.id
   * ```
   */
  params: Record<string, string | undefined> = Object.create(null) as Record<
    string,
    string | undefined
  >

  /**
   * Whether guests can run the handler.
   */
  isPublic: boolean

  /**
   * HTTP request data. Only available for HTTP requests.
   */
  http?: HttpData

  /**
   * The authenticated user, usually set by middleware.
   */
  user?: User

  /**
   * Callback that receives recoverable defects reported during this request.
   * Integrations set it from `App.getDefectReporter()`, and middleware can
   * read or override it. When omitted, `reportDefect` falls back to
   * `console.warn`.
   *
   * @example
   * ```ts
   * ctx.onDefect = (defect, ctx) => {
   *   logger.warn({ resource: ctx.resource, name: ctx.name }, defect.message)
   * }
   * ```
   */
  onDefect?: DefectReporter

  /**
   * Address of the enclosing zone when an action was invoked from inside a
   * zone. Parsed by `HttpKernel` from the `x-backlit-zone` header.
   *
   * @example
   * ```ts
   * if (ctx.sourceZone?.zone === 'totals') {
   *   return ctx.refreshCurrentZone()
   * }
   * ```
   */
  sourceZone?: ZoneAddress

  /**
   * Preloaded data passed when embedding a zone. Always `undefined` on
   * top-level requests and fresh child contexts.
   *
   * @example
   * ```ts
   * const invoice = ctx.embedData ?? (await findInvoice(ctx.params.id))
   * ```
   */
  embedData?: unknown

  /**
   * Stable embed identifier for the currently executing embedded zone.
   * `undefined` on top-level requests.
   *
   * @example
   * ```ts
   * const currentEmbedId = ctx.embedId
   * ```
   */
  embedId?: string

  /**
   * Raw URL or transport state for the current handler. On view requests this
   * holds the `v[...]` namespace; on zone requests and embedded child contexts
   * this holds the `e[embedId][...]` slice. Defaults to an empty
   * null-prototype object.
   *
   * @example
   * ```ts
   * const rawPage = ctx.state.page
   * ```
   */
  state: RawStateRecord = Object.create(null) as RawStateRecord

  /**
   * Raw per-embed state slices keyed by embed ID (`e[embedId][...]`), shared by
   * reference across child contexts so nested embedded zones receive their own
   * state slices. Defaults to an empty null-prototype object.
   *
   * @example
   * ```ts
   * const totalsState = ctx.embedStates.totals
   * ```
   */
  embedStates: Readonly<Record<string, RawStateRecord>> = Object.create(null) as Record<
    string,
    RawStateRecord
  >

  /**
   * Request-wide set of embed IDs already claimed in this request tree. Shared
   * by reference across all child contexts so concurrent sibling and nested
   * embeds detect duplicate `embedId`s.
   *
   * @example
   * ```ts
   * if (ctx.embedIds.has(embedId)) {
   *   throw new RuntimeException(`Duplicate embed ID "${embedId}"`)
   * }
   * ```
   */
  readonly embedIds: Set<string> = new Set()

  /**
   * Tracks active zones in the current execution chain so zone embedding can
   * detect direct and indirect circular chains. Each child context receives an
   * independent clone so concurrent sibling branches do not interfere.
   *
   * @example
   * ```ts
   * ctx.zonesReference.track('invoices', 'totals')
   * ```
   */
  readonly zonesReference: ZonesReference = new ZonesReference()

  /**
   * @param values - Handler address, transport data, optional user, optional
   *   defect reporter, optional enclosing zone address and optional embed ID.
   *   If omitted, `args` defaults to an empty array.
   *
   * @example
   * ```ts
   * const ctx = new Context({
   *   kind: 'view',
   *   resource: 'invoices',
   *   name: 'index',
   *   isPublic: true,
   * })
   * ```
   */
  constructor(values: CreateContextOptions) {
    super()
    this.kind = values.kind
    this.resource = values.resource
    this.name = values.name
    this.args = values.args ?? []
    this.isPublic = values.isPublic
    if (values.http !== undefined) {
      this.http = values.http
    }
    if (values.user !== undefined) {
      this.user = values.user
    }
    // beacon-allow server-api-design: "Check at run time the config that the consumer gives when it sets up the package" — Context relies on TypeScript types for optional callback validation, matching App and defineApp.
    if (values.onDefect !== undefined) {
      this.onDefect = values.onDefect
    }
    if (values.sourceZone !== undefined) {
      this.sourceZone = values.sourceZone
    }
    if (values.embedId !== undefined) {
      this.embedId = values.embedId
    }
    if (values.state !== undefined) {
      this.state = values.state
    }
    if (values.embedStates !== undefined) {
      this.embedStates = values.embedStates
    }
  }

  /**
   * Derive a child context for a nested handler execution such as an embedded
   * zone. Copies own enumerable properties (`user`, `http`, `onDefect` and
   * middleware properties) by reference, initializes a fresh empty
   * null-prototype `params` map, clears `sourceZone` and `embedData` to
   * `undefined`, sets `embedId` from `values`, slices `state` from
   * `embedStates[embedId]` (defaulting to an empty null-prototype object),
   * shares `embedStates` and `embedIds` by reference across the request tree,
   * and clones `zonesReference` so concurrent sibling branches stay isolated.
   *
   * @param values - Handler address, optional arguments, visibility and embed
   *   ID for the child context
   *
   * @example
   * ```ts
   * const childCtx = ctx.child({
   *   kind: 'zone',
   *   resource: 'invoices',
   *   name: 'totals',
   *   args: ['42'],
   *   isPublic: false,
   *   embedId: 'totals',
   * })
   * ```
   */
  // beacon-allow server/code-style.md: "Keep a public method short. When it has three or more steps that each deserve a name, call each step as a #private method" — Decision 0081 forbids #private members on Context so emitted .d.ts stays structural for HandlerContext<Params> in @usebacklit/sdk.
  child(
    values: Pick<CreateContextOptions, 'kind' | 'resource' | 'name' | 'args' | 'isPublic'> &
      Required<Pick<CreateContextOptions, 'embedId'>>
  ): Context {
    debug(
      'creating child %s context "%s.%s" (embedId "%s") from %s "%s.%s"',
      values.kind,
      values.resource,
      values.name,
      values.embedId,
      this.kind,
      this.resource,
      this.name
    )

    const slice = Object.hasOwn(this.embedStates, values.embedId)
      ? this.embedStates[values.embedId]
      : undefined
    const childState =
      typeof slice === 'object' && slice !== null && !Array.isArray(slice)
        ? slice
        : (Object.create(null) as RawStateRecord)

    const child = new Context({
      kind: values.kind,
      resource: values.resource,
      name: values.name,
      ...(values.args !== undefined && { args: [...values.args] }),
      isPublic: values.isPublic,
      embedId: values.embedId,
      state: childState,
      embedStates: this.embedStates,
    })

    /**
     * Share the request-wide embed ID set by reference so concurrent sibling
     * and nested branches detect duplicate embed IDs across the request tree.
     */
    Object.defineProperty(child, 'embedIds', {
      value: this.embedIds,
      enumerable: true,
      writable: false,
      configurable: false,
    })

    /**
     * Clone the parent’s tracked zones onto the child so nested chains stay
     * intact while concurrent sibling branches remain isolated.
     */
    Object.defineProperty(child, 'zonesReference', {
      value: this.zonesReference.clone(),
      enumerable: true,
      writable: false,
      configurable: false,
    })

    /**
     * Copy own enumerable properties (`user`, `http`, `onDefect` and
     * middleware-attached values) by reference.
     */
    Object.entries(this).forEach(([key, value]) => {
      /**
       * Skip properties that `child()` replaces or resets.
       */
      if (CHILD_EXCLUDED_KEYS.has(key)) {
        return
      }
      Object.defineProperty(child, key, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      })
    })

    return child
  }

  /**
   * Report a recoverable defect on this request. Calls the configured
   * `onDefect` callback with `{ message }` and this context, or writes a
   * tagged `console.warn` when no reporter is configured. Reports every call
   * without deduplication.
   *
   * @param message - Human-readable description of the defect
   *
   * @example
   * ```ts
   * ctx.reportDefect('Unknown tone "brand"; falling back to neutral')
   * ```
   */
  reportDefect(message: string): void {
    /**
     * Forward the defect to the configured reporter
     */
    if (this.onDefect !== undefined) {
      debug('reporting defect for %s "%s.%s": %s', this.kind, this.resource, this.name, message)
      this.onDefect({ message }, this)
      return
    }

    /**
     * Fall back to console.warn when no reporter is configured
     */
    debug(
      'no defect reporter configured for %s "%s.%s", falling back to console.warn: %s',
      this.kind,
      this.resource,
      this.name,
      message
    )
    // beacon-allow server-api-design: "Print only from the command" — a defect is a recoverable configuration or data problem that does not throw, so falling back to console.warn surfaces it during development and production when no custom onDefect callback is configured.
    // beacon-allow server-package-design: "When the consumer gives no logger, write no logs" — recoverable defects would vanish silently without a default fallback, so reportDefect warns via console.warn tagged with the handler address when onDefect is omitted.
    console.warn(`[backlit] ${this.kind} "${this.resource}.${this.name}": ${message}`)
  }
}
