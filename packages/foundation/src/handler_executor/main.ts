/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'

import { Context } from '../context.ts'
import debug from '../debug.ts'
import { UnauthorizedException } from '../errors.ts'
import type {
  CreateContextOptions,
  ExecuteChildOptions,
  HandlerAddress,
  HandlerResult,
  ResolvedHandler,
} from '../types.ts'

/**
 * Authentication error messages by handler kind.
 */
const UNAUTHENTICATED_MESSAGES = {
  view: 'Sign in to see this view',
  zone: 'Sign in to see this zone',
  action: 'Sign in to run this action',
} as const

/**
 * Owns context preparation, private-by-default `401` authentication checks,
 * parameter mapping and handler invocation in one place and order.
 *
 * `App.resolve` returns a `HandlerExecutor` for top-level requests handled by
 * `HttpKernel` and other integrations, while internal callers such as embedded
 * zones construct a `HandlerExecutor` and call `executeChild` against the
 * parent context.
 *
 * @example
 * ```ts
 * const executor = new HandlerExecutor(
 *   { kind: 'zone', resource: 'invoices', name: 'payments', args: ['42'] },
 *   { isPublic: false, params: ['id'], execute: (ctx) => payments.execute(ctx) }
 * )
 * const result = await executor.executeChild(parentCtx, { embedData: invoice })
 * ```
 */
// beacon-allow server-package-design: "Ship test factories when a consumer imports a class of the package to build on it, and uses that class in its own tests" — consumers obtain HandlerExecutor from App.resolve with InMemoryResolver or construct it directly from a HandlerAddress and ResolvedHandler, matching App and HttpKernel which also omit factories.
export class HandlerExecutor implements ResolvedHandler {
  /**
   * Whether guests can run the handler. Strictly coerced from `handler.isPublic === true`.
   *
   * @example
   * ```ts
   * const requiresAuth = !executor.isPublic
   * ```
   */
  readonly isPublic: boolean

  /**
   * Path parameter names in argument order when declared by the handler.
   *
   * @example
   * ```ts
   * const declaredParams = executor.params
   * ```
   */
  readonly params?: readonly string[]

  /**
   * Defensive copy of the handler address.
   */
  #address: HandlerAddress

  /**
   * Underlying handler invoked after checks and parameter preparation pass.
   */
  #handler: ResolvedHandler

  /**
   * @param address - Handler kind, resource, name and path arguments
   * @param handler - Resolved handler visibility, optional parameter names and execute callback
   *
   * @example
   * ```ts
   * const executor = new HandlerExecutor(
   *   { kind: 'view', resource: 'invoices', name: 'show', args: ['42'] },
   *   { isPublic: false, params: ['id'], execute: (ctx) => show.execute(ctx) }
   * )
   * ```
   */
  constructor(address: HandlerAddress, handler: ResolvedHandler) {
    const expectedArgumentCount = handler.params?.length
    const hasMismatchedArgumentCount =
      expectedArgumentCount !== undefined && expectedArgumentCount !== address.args.length

    /**
     * Every declared parameter is required in path order.
     */
    if (hasMismatchedArgumentCount) {
      throw new InvalidArgumentsException(
        `The ${address.kind} "${address.resource}.${address.name}" expects ${expectedArgumentCount} argument(s), received ${address.args.length}`
      )
    }

    this.#address = {
      kind: address.kind,
      resource: address.resource,
      name: address.name,
      args: [...address.args],
    }
    this.#handler = handler

    /**
     * Require a literal boolean so a string such as `'false'` cannot expose a private handler.
     */
    this.isPublic = handler.isPublic === true

    if (handler.params !== undefined) {
      this.params = Object.freeze([...handler.params])
    }
  }

  /**
   * Build a root `Context` for this handler with optional transport data, user,
   * defect reporter and enclosing zone address.
   *
   * @param options - Optional request data for the root context
   *
   * @example
   * ```ts
   * const ctx = executor.createContext({ http, onDefect })
   * ```
   */
  createContext(
    options: Pick<CreateContextOptions, 'http' | 'user' | 'onDefect' | 'sourceZone'> = {}
  ): Context {
    return new Context({
      kind: this.#address.kind,
      resource: this.#address.resource,
      name: this.#address.name,
      args: [...this.#address.args],
      isPublic: this.isPublic,
      ...(options.http !== undefined && { http: options.http }),
      ...(options.user !== undefined && { user: options.user }),
      ...(options.onDefect !== undefined && { onDefect: options.onDefect }),
      ...(options.sourceZone !== undefined && { sourceZone: options.sourceZone }),
    })
  }

  /**
   * Run the handler on `ctx`. Enforces private-by-default authentication
   * (throwing `UnauthorizedException` when unauthenticated), populates
   * null-prototype `ctx.params` when the handler declares parameter names, and
   * invokes the handler.
   *
   * @param ctx - The request context for this execution
   * @param input - Optional action input
   *
   * @example
   * ```ts
   * const result = await executor.execute(ctx)
   * ```
   */
  // beacon-allow server-package-design: "Trace each public method that does I/O, or that takes a varying amount of time and can fail" — request-level tracing lives on HttpKernel.handle (backlit.foundation.http.handle); HandlerExecutor logs handler and embedded-zone executions via obug debug logs instead of emitting nested tracing spans.
  async execute(ctx: Context, input?: unknown): Promise<HandlerResult> {
    const isUnauthorized = !this.isPublic && ctx.user === undefined

    /**
     * Reject unauthenticated requests to private handlers before invoking the handler.
     */
    if (isUnauthorized) {
      debug(
        'private %s "%s.%s" requires authentication (401)',
        this.#address.kind,
        this.#address.resource,
        this.#address.name
      )
      throw new UnauthorizedException(UNAUTHENTICATED_MESSAGES[this.#address.kind])
    }

    /**
     * Populate the null-prototype parameter map when the handler declares parameter names.
     */
    if (this.params !== undefined) {
      const params = Object.create(null) as Record<string, string>
      this.params.forEach((name, index) => {
        const value = this.#address.args[index]
        if (value !== undefined) {
          params[name] = value
        }
      })
      ctx.params = params
    }

    debug('executing %s "%s.%s"', this.#address.kind, this.#address.resource, this.#address.name)
    return this.#handler.execute(ctx, input)
  }

  /**
   * Derive a child context from `parent` via `parent.child(...)`, forwarding
   * optional `embedId`, attaching optional preloaded `embedData`, and running
   * the handler through `execute`.
   *
   * @param parent - Enclosing request context to derive the child from
   * @param options - Optional action input, `embedId` and preloaded `embedData`
   *
   * @example
   * ```ts
   * const result = await executor.executeChild(parentCtx, {
   *   embedId: 'payments',
   *   embedData: invoice,
   * })
   * ```
   */
  async executeChild(parent: Context, options: ExecuteChildOptions = {}): Promise<HandlerResult> {
    debug(
      'executing child %s "%s.%s" (%s, %s)',
      this.#address.kind,
      this.#address.resource,
      this.#address.name,
      options.embedId !== undefined ? `embedId "${options.embedId}"` : 'without embedId',
      options.embedData !== undefined ? 'with embedData' : 'without embedData'
    )

    const childCtx = parent.child({
      kind: this.#address.kind,
      resource: this.#address.resource,
      name: this.#address.name,
      args: [...this.#address.args],
      isPublic: this.isPublic,
      ...(options.embedId !== undefined && { embedId: options.embedId }),
    })

    /**
     * Assign preloaded embed data after cloning so `ctx.child()` remains
     * independent of zone embedding.
     */
    if (options.embedData !== undefined) {
      childCtx.embedData = options.embedData
    }

    return this.execute(childCtx, options.input)
  }
}
