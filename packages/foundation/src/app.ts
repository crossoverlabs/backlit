/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'
import type { ErrorResponse, Manifest } from '@usebacklit/protocol'

import packageJson from '../package.json' with { type: 'json' }
import type { Context } from './context.ts'
import debug from './debug.ts'
import type {
  ActionAddress,
  AdapterContract,
  AppOptions,
  CallAddress,
  HandlerResult,
  Handler,
  Resolution,
  ResolverContract,
  ViewAddress,
  ZoneAddress,
} from './types.ts'

/**
 * Authentication error messages by address kind.
 */
const UNAUTHENTICATED_MESSAGES = {
  view: 'Sign in to see this view',
  zone: 'Sign in to see this zone',
  action: 'Sign in to run this action',
} as const

/**
 * An integration uses `App` to find and run views, zones and actions. The
 * integration resolves the address with `resolve`, creates a `Context` instance
 * and runs its own middleware before invoking the appropriate entry point.
 *
 * @example
 * ```ts
 * const app = new App(resolver, { manifest })
 * app.mount(adonisjs(router, { middleware }))
 *
 * const result = await app.renderView(ctx, { resource: 'invoices', view: 'show', args: ['7'] })
 * ```
 */
export class App {
  /**
   * Finds the handler for each address
   */
  #resolver: ResolverContract

  /**
   * Client configuration returned by `getManifest`
   */
  #manifest: Manifest | undefined

  /**
   * @param resolver - Finds the handler for each address
   * @param options - Optional client manifest
   *
   * @example
   * ```ts
   * const app = new App(resolver, { manifest })
   * ```
   */
  constructor(resolver: ResolverContract, options: AppOptions = {}) {
    this.#assertResolver(resolver)
    this.#assertOptions(options)
    this.#resolver = resolver
    this.#manifest =
      options.manifest === undefined
        ? undefined
        : { ...options.manifest, backlit: packageJson.version }

    debug('app created %s', this.#manifest === undefined ? 'with no manifest' : 'with a manifest')
  }

  /**
   * Require `view`, `zone` and `action` methods even when callers bypass
   * TypeScript. An invalid resolver raises `InvalidArgumentsException`.
   */
  #assertResolver(resolver: ResolverContract): void {
    const isObject = typeof resolver === 'object' && resolver !== null && !Array.isArray(resolver)
    const hasMethods =
      isObject &&
      typeof resolver.view === 'function' &&
      typeof resolver.zone === 'function' &&
      typeof resolver.action === 'function'

    /**
     * The resolver must support all three kinds of lookup.
     */
    if (!hasMethods) {
      throw new InvalidArgumentsException(
        'Invalid App arguments. The resolver must implement view(), zone() and action()'
      )
    }
  }

  /**
   * Validate app options at runtime for callers that bypass TypeScript.
   * Invalid options raise `InvalidArgumentsException`.
   */
  #assertOptions(options: AppOptions): void {
    /**
     * Reject null and primitive values.
     */
    const isOptionsObject = typeof options === 'object' && options !== null
    if (!isOptionsObject) {
      throw new InvalidArgumentsException('Invalid App options. The options must be an object')
    }

    /**
     * Without a manifest, `getManifest` returns `null`.
     */
    if (options.manifest === undefined) {
      return
    }

    /**
     * The manifest is one JSON object
     */
    const isObject =
      typeof options.manifest === 'object' &&
      options.manifest !== null &&
      !Array.isArray(options.manifest)
    if (!isObject) {
      throw new InvalidArgumentsException(
        'Invalid App options. The "manifest" option must be an object'
      )
    }

    this.#assertManifestIsSerializable(options.manifest)
  }

  /**
   * Try serializing the manifest at startup. Circular references and BigInt
   * values cause `JSON.stringify` to throw a TypeError.
   */
  #assertManifestIsSerializable(manifest: Manifest): void {
    try {
      JSON.stringify(manifest)
    } catch (error) {
      /**
       * Wrap serialization errors and preserve their original cause.
       */
      if (error instanceof TypeError) {
        throw new InvalidArgumentsException(
          'Invalid App options. The "manifest" option must be JSON-serializable',
          { cause: error }
        )
      }

      throw error
    }
  }

  /**
   * Include the package version in the error response.
   */
  #createErrorResponse(status: number, message: string): ErrorResponse {
    return { backlit: packageJson.version, type: 'error', status, message }
  }

  /**
   * Pass this app to the adapter so it can register routes or start listening.
   *
   * @param adapter - Integration that receives the app
   *
   * @example
   * ```ts
   * app.mount(adonisjs(router, { middleware }))
   * ```
   */
  mount(adapter: AdapterContract): void {
    adapter.attach(this)
  }

  /**
   * Return the client configuration for the first render, or `null` if the app
   * has no manifest. The `backlit` property contains the package version.
   * Reading the manifest does not run a handler.
   *
   * @example
   * ```ts
   * const manifest = app.getManifest()
   * ```
   */
  getManifest(): Manifest | null {
    return this.#manifest ?? null
  }

  /**
   * Check whether the address exists and is public before running middleware.
   * An incorrect argument count makes the address unknown. This check never
   * runs the handler.
   *
   * @param kind - The kind of handler to look up
   * @param address - The resource, handler name and arguments
   *
   * @example
   * ```ts
   * const { isFound, isPublic } = await app.resolve('view', {
   *   resource: 'invoices',
   *   view: 'show',
   *   args: ['7'],
   * })
   * ```
   */
  async resolve(kind: 'view', address: ViewAddress): Promise<Resolution>
  /**
   * Check whether the zone exists and is public without running it.
   *
   * @param kind - The handler kind (`'zone'`)
   * @param address - The resource, zone name and arguments
   *
   * @example
   * ```ts
   * const { isFound, isPublic } = await app.resolve('zone', {
   *   resource: 'invoices',
   *   zone: 'totals',
   *   args: ['7'],
   * })
   * ```
   */
  async resolve(kind: 'zone', address: ZoneAddress): Promise<Resolution>
  /**
   * Check whether the action exists and is public without running it.
   *
   * @param kind - The handler kind (`'action'`)
   * @param address - The resource, action name and arguments
   *
   * @example
   * ```ts
   * const { isFound, isPublic } = await app.resolve('action', {
   *   resource: 'invoices',
   *   action: 'send',
   *   args: ['7'],
   * })
   * ```
   */
  async resolve(kind: 'action', address: ActionAddress): Promise<Resolution>
  async resolve(
    ...kindAndAddress: ['view', ViewAddress] | ['zone', ZoneAddress] | ['action', ActionAddress]
  ): Promise<Resolution> {
    const callAddress = this.#normalizeAddress(...kindAndAddress)
    const handler = await this.#findMatchingHandler(callAddress)

    /**
     * Treat an incorrect argument count like an unknown address.
     */
    if (handler === null) {
      return { isFound: false, isPublic: false }
    }

    /**
     * Require a literal boolean so a string such as `'false'` cannot expose a private handler.
     */
    return { isFound: true, isPublic: handler.isPublic === true }
  }

  /**
   * Render a view.
   *
   * Return 404 if the address is unknown or the argument count is wrong.
   * Return 401 if the view is private and `ctx.user` is missing. Otherwise,
   * set `ctx.args` and `ctx.params` and return the handler’s response or stream.
   *
   * @param ctx - The `Context` passed to the view handler
   * @param address - The address of the view
   *
   * @example
   * ```ts
   * const result = await app.renderView(ctx, { resource: 'invoices', view: 'show', args: ['7'] })
   * ```
   */
  async renderView(ctx: Context, address: ViewAddress): Promise<HandlerResult> {
    return this.#invokeHandler(ctx, this.#normalizeAddress('view', address), undefined)
  }

  /**
   * Render a single zone, for example when the client refreshes it.
   *
   * Return 404 if the address is unknown or the argument count is wrong.
   * Return 401 if the zone is private and `ctx.user` is missing. Otherwise,
   * set `ctx.args` and `ctx.params` and return the handler’s response or stream.
   *
   * @param ctx - The `Context` passed to the zone handler
   * @param address - The address of the zone
   *
   * @example
   * ```ts
   * const result = await app.renderZone(ctx, { resource: 'invoices', zone: 'payments', args: ['7'] })
   * ```
   */
  async renderZone(ctx: Context, address: ZoneAddress): Promise<HandlerResult> {
    return this.#invokeHandler(ctx, this.#normalizeAddress('zone', address), undefined)
  }

  /**
   * Run an action with the input supplied by the integration, such as the
   * parsed HTTP request body.
   *
   * Return 404 if the address is unknown or the argument count is wrong.
   * Return 401 if the action is private and `ctx.user` is missing. Otherwise,
   * set `ctx.args` and `ctx.params` and return the handler’s response or stream.
   *
   * @param ctx - The `Context` passed to the action handler
   * @param address - The address of the action
   * @param input - The input of the action, such as the body of an HTTP request
   *
   * @example
   * ```ts
   * const result = await app.invokeAction(
   *   ctx,
   *   { resource: 'invoices', action: 'approve', args: ['7'] },
   *   { note: 'Paid' }
   * )
   * ```
   */
  async invokeAction(ctx: Context, address: ActionAddress, input: unknown): Promise<HandlerResult> {
    return this.#invokeHandler(ctx, this.#normalizeAddress('action', address), input)
  }

  /**
   * Normalize view, zone and action addresses for handler lookup. Treat
   * missing arguments as an empty list, as the Context constructor does.
   */
  #normalizeAddress(
    ...[kind, address]: ['view', ViewAddress] | ['zone', ZoneAddress] | ['action', ActionAddress]
  ): CallAddress {
    const args = Array.isArray(address.args) ? address.args : []
    if (kind === 'view') {
      return { kind, resource: address.resource, name: address.view, args }
    }
    if (kind === 'zone') {
      return { kind, resource: address.resource, name: address.zone, args }
    }
    return { kind, resource: address.resource, name: address.action, args }
  }

  /**
   * Treat handlers that omit `params` as having no parameters.
   */
  #paramNamesOf(handler: Handler): readonly string[] {
    return Array.isArray(handler.params) ? handler.params : []
  }

  /**
   * Returns the handler only if the address exists and the argument count
   * matches its parameter list.
   */
  async #findMatchingHandler(callAddress: CallAddress): Promise<Handler | null> {
    const handler = await this.#resolveHandlerByKind(callAddress)

    /**
     * The resolver does not know the address
     */
    if (handler === null) {
      debug('unknown %s "%s.%s"', callAddress.kind, callAddress.resource, callAddress.name)
      return null
    }

    /**
     * Every parameter is required. Reject both missing and extra arguments.
     */
    const paramNames = this.#paramNamesOf(handler)
    if (paramNames.length !== callAddress.args.length) {
      debug(
        '%s "%s.%s" argument count mismatch (expected %d, received %d)',
        callAddress.kind,
        callAddress.resource,
        callAddress.name,
        paramNames.length,
        callAddress.args.length
      )
      return null
    }

    return handler
  }

  /**
   * Ask the resolver for the view, zone or action handler at this address.
   */
  async #resolveHandlerByKind(callAddress: CallAddress): Promise<Handler | null> {
    if (callAddress.kind === 'view') {
      return this.#resolver.view({
        resource: callAddress.resource,
        view: callAddress.name,
        args: callAddress.args,
      })
    }
    if (callAddress.kind === 'zone') {
      return this.#resolver.zone({
        resource: callAddress.resource,
        zone: callAddress.name,
        args: callAddress.args,
      })
    }
    return this.#resolver.action({
      resource: callAddress.resource,
      action: callAddress.name,
      args: callAddress.args,
    })
  }

  /**
   * Return 404 for an unknown address or 401 if a private handler requires
   * a signed-in user and `ctx.user` is missing. Otherwise, set `ctx.args` and
   * `ctx.params` and run the handler.
   */
  async #invokeHandler(
    ctx: Context,
    callAddress: CallAddress,
    input: unknown
  ): Promise<HandlerResult> {
    const handler = await this.#findMatchingHandler(callAddress)

    /**
     * Return the same error for an unknown handler and a wrong argument count.
     */
    if (handler === null) {
      debug(
        'no matching handler for %s "%s.%s" (404)',
        callAddress.kind,
        callAddress.resource,
        callAddress.name
      )
      return this.#createErrorResponse(
        404,
        `Unknown ${callAddress.kind} "${callAddress.resource}.${callAddress.name}"`
      )
    }

    /**
     * Private handlers require a signed-in user.
     */
    const isPrivateCallWithoutUser = handler.isPublic !== true && ctx.user === undefined
    if (isPrivateCallWithoutUser) {
      debug(
        'private %s "%s.%s" requires authentication (401)',
        callAddress.kind,
        callAddress.resource,
        callAddress.name
      )
      return this.#createErrorResponse(401, UNAUTHENTICATED_MESSAGES[callAddress.kind])
    }

    ctx.args = callAddress.args
    ctx.params = this.#paramsOf(handler, callAddress.args)
    return await handler.call(ctx, input)
  }

  /**
   * Map arguments to parameter names. A null prototype lets handlers use
   * `__proto__` as a parameter and keeps undeclared names such as
   * `constructor` undefined.
   */
  #paramsOf(handler: Handler, args: string[]): Record<string, string> {
    const params = Object.create(null) as Record<string, string>
    const paramNames = this.#paramNamesOf(handler)
    args.forEach((value, index) => {
      const name = paramNames[index]

      /**
       * `#findMatchingHandler` already verified that each argument has a name.
       */
      if (name !== undefined) {
        params[name] = value
      }
    })
    return params
  }
}
