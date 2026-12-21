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
import type { DefectReporter, HandlerKind, HttpData, User } from './types.ts'

/**
 * Defect reporters stored per `Context` instance. Keeping this callback out of
 * a `#private` field avoids emitting `#private;` in `Context`'s declaration
 * file, which would make `Context` nominal and break `HandlerContext<Params>`
 * (`Omit<Context, 'args' | 'params'> & ...`) extending `Context` in `sdk`.
 */
// beacon-allow server-code-style: "Make each field and method that only the class uses an ECMAScript `#private` member" — emitting `#private;` on `Context` makes the class nominal in `.d.ts` and breaks `HandlerContext<Params>` (`Omit<Context, 'args' | 'params'>`) assignability to `Context` in `@usebacklit/sdk`.
const defectReporters = new WeakMap<Context, DefectReporter>()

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
   * Before running the handler, the resolver populates the map using the
   * handler’s parameter names. The map has no prototype, so undeclared names
   * such as `constructor` return `undefined`.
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
   * @param values - Handler address, transport data, optional user and optional
   *   defect reporter. If omitted, `args` defaults to an empty array.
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
  constructor(values: {
    kind: HandlerKind
    resource: string
    name: string
    args?: string[]
    isPublic: boolean
    http?: HttpData
    user?: User
    onDefect?: DefectReporter
  }) {
    super()
    this.kind = values.kind
    this.resource = values.resource
    this.name = values.name
    this.args = values.args ?? []
    this.isPublic = values.isPublic
    // beacon-allow server-api-design: "Check at run time the config that the consumer gives when it sets up the package" — @usebacklit/foundation is an internal server core package without @poppinss/exception; TypeScript types and @usebacklit/sdk own consumer config validation.
    if (values.onDefect !== undefined) {
      defectReporters.set(this, values.onDefect)
    }

    if (values.http !== undefined) {
      this.http = values.http
    }
    if (values.user !== undefined) {
      this.user = values.user
    }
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
    const onDefect = defectReporters.get(this)

    /**
     * Forward the defect to the configured reporter
     */
    if (onDefect !== undefined) {
      debug('reporting defect for %s "%s.%s": %s', this.kind, this.resource, this.name, message)
      onDefect({ message }, this)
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
