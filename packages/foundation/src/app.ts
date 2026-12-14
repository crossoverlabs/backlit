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
  CallResult,
  Handler,
  Resolution,
  Resolver,
  ViewAddress,
  ZoneAddress,
} from './types.ts'

/**
 * An address of one of the three kinds, with the name of the view, the zone
 * or the action in `name`. The entry points turn their address into it, so
 * that one step finds and runs each kind.
 */
type CallTarget = {
  kind: 'view' | 'zone' | 'action'
  resource: string
  name: string
  args: string[]
}

/**
 * The message of the `error` response with status `401`, by the kind of the
 * address.
 */
const UNAUTHENTICATED_MESSAGES = {
  view: 'Sign in to see this view',
  zone: 'Sign in to see this zone',
  action: 'Sign in to run this action',
} as const

/**
 * The core of Backlit. An adapter, an MCP server or an AI tool runs a view, a
 * zone or an action through its entry points. The resolver finds the handler
 * of an address, and the app runs it.
 *
 * The entry points do not run middleware. The integration calls `resolve`,
 * sets the address on the context, runs its middleware chain, and then calls
 * an entry point.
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
   * Finds the handler of the address of each call
   */
  #resolver: Resolver

  /**
   * The startup data of the client, which `getManifest` gives
   */
  #manifest: Manifest | undefined

  /**
   * @param resolver - Finds the handler of the address of each call
   * @param options - The manifest of the app
   *
   * @example
   * ```ts
   * const app = new App(resolver, { manifest })
   * ```
   */
  constructor(resolver: Resolver, options: AppOptions = {}) {
    this.#assertOptions(options)
    this.#resolver = resolver
    this.#manifest =
      options.manifest === undefined
        ? undefined
        : { ...options.manifest, backlit: packageJson.version }

    debug('app created %s', this.#manifest === undefined ? 'with no manifest' : 'with a manifest')
  }

  /**
   * Checks the options at run time, because an app that does not use
   * TypeScript can pass them. It throws `InvalidArgumentsException` for a
   * wrong option.
   */
  #assertOptions(options: AppOptions): void {
    /**
     * The options are one object
     */
    const isOptionsObject = typeof options === 'object' && options !== null
    if (!isOptionsObject) {
      throw new InvalidArgumentsException('Invalid App options. The options must be an object')
    }

    /**
     * With no `manifest`, `getManifest` gives `null`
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

    this.#assertManifestIsJson(options.manifest)
  }

  /**
   * Checks that JSON can carry the manifest, so that the manifest route
   * cannot fail on a call. `JSON.stringify` throws a `TypeError` for a
   * circular value or a `BigInt`.
   */
  #assertManifestIsJson(manifest: Manifest): void {
    try {
      JSON.stringify(manifest)
    } catch (error) {
      /**
       * A value that JSON cannot carry
       */
      if (error instanceof TypeError) {
        throw new InvalidArgumentsException(
          'Invalid App options. JSON cannot carry the "manifest" option',
          { cause: error }
        )
      }

      throw error
    }
  }

  /**
   * An `error` response with the release version of the packages.
   */
  #error(status: number, message: string): ErrorResponse {
    return { backlit: packageJson.version, type: 'error', status, message }
  }

  /**
   * Gives this `App` to an adapter. The adapter adds its routes, or starts to
   * listen, and runs the calls that it gets through this `App`.
   *
   * @param adapter - The integration that runs the calls of this `App`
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
   * Gives the startup data that the client gets one time, before its first
   * render, or `null` when the app has no manifest. Its `backlit` is the
   * release version of the packages, as in each Backlit response. It runs no
   * handler.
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
   * Gives whether the address exists and whether it is public. An address
   * whose count of args differs from the count of the params of its handler
   * is not found. It runs nothing. The integration calls it before the
   * middleware chain.
   *
   * @param kind - Whether the address is of a view, of a zone or of an action
   * @param address - The address of the view, of the zone or of the action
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
  async resolve(kind: 'zone', address: ZoneAddress): Promise<Resolution>
  async resolve(kind: 'action', address: ActionAddress): Promise<Resolution>
  async resolve(
    ...call: ['view', ViewAddress] | ['zone', ZoneAddress] | ['action', ActionAddress]
  ): Promise<Resolution> {
    const target = this.#targetOf(...call)
    const handler = await this.#find(target)

    /**
     * The resolver does not know the address, or the count of its args
     * differs
     */
    if (handler === null) {
      return { isFound: false, isPublic: false }
    }

    /**
     * Only `true` makes an address public, so a value of a resolver that is
     * not a boolean, such as `'false'`, keeps it private
     */
    return { isFound: true, isPublic: handler.isPublic === true }
  }

  /**
   * Renders a view. It gives an `error` response with status `404` for an
   * address that the resolver does not know, or whose count of args differs
   * from the count of the params of the view. It gives an `error` response
   * with status `401` for a private view when `ctx.user` is not set.
   * Otherwise it sets `ctx.args` and `ctx.params`, and gives the result of
   * the view: one response, or a stream.
   *
   * @param ctx - The context of the call
   * @param address - The address of the view
   *
   * @example
   * ```ts
   * const result = await app.renderView(ctx, { resource: 'invoices', view: 'show', args: ['7'] })
   * ```
   */
  async renderView(ctx: Context, address: ViewAddress): Promise<CallResult> {
    return this.#call(ctx, this.#targetOf('view', address), undefined)
  }

  /**
   * Renders a zone on its own, such as for a refresh of the zone. It gives an
   * `error` response with status `404` for an address that the resolver does
   * not know, or whose count of args differs from the count of the params of
   * the zone. It gives an `error` response with status `401` for a private
   * zone when `ctx.user` is not set. Otherwise it sets `ctx.args` and
   * `ctx.params`, and gives the result of the zone: one response, or a
   * stream.
   *
   * @param ctx - The context of the call
   * @param address - The address of the zone
   *
   * @example
   * ```ts
   * const result = await app.renderZone(ctx, { resource: 'invoices', zone: 'payments', args: ['7'] })
   * ```
   */
  async renderZone(ctx: Context, address: ZoneAddress): Promise<CallResult> {
    return this.#call(ctx, this.#targetOf('zone', address), undefined)
  }

  /**
   * Invokes an action with its input. The integration reads the input, such
   * as the body of an HTTP request, before it calls this method.
   *
   * It gives an `error` response with status `404` for an address that the
   * resolver does not know, or whose count of args differs from the count of
   * the params of the action. It gives an `error` response with status `401`
   * for a private action when `ctx.user` is not set. Otherwise it sets
   * `ctx.args` and `ctx.params`, and gives the result of the action: one
   * response, or a stream.
   *
   * @param ctx - The context of the call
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
  async invokeAction(ctx: Context, address: ActionAddress, input: unknown): Promise<CallResult> {
    return this.#call(ctx, this.#targetOf('action', address), input)
  }

  /**
   * Turns the address of one kind into the target that `#find` and `#call`
   * take. An address with no list in `args`, such as from an integration
   * that does not use TypeScript, has no args, as `new Context` gives.
   */
  #targetOf(
    ...[kind, address]: ['view', ViewAddress] | ['zone', ZoneAddress] | ['action', ActionAddress]
  ): CallTarget {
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
   * The names of the params of a handler. A handler with no list in
   * `params`, such as from a resolver that does not use TypeScript, has no
   * params.
   */
  #paramNamesOf(handler: Handler): readonly string[] {
    return Array.isArray(handler.params) ? handler.params : []
  }

  /**
   * Gives the handler of a target, or `null` when the resolver does not know
   * the address, or when the count of its args differs from the count of the
   * params of its handler.
   */
  async #find(target: CallTarget): Promise<Handler | null> {
    const handler = await this.#lookup(target)

    /**
     * The resolver does not know the address
     */
    if (handler === null) {
      debug('%s "%s.%s" is not known', target.kind, target.resource, target.name)
      return null
    }

    /**
     * Each param is required, so another count of args is another address
     */
    const paramNames = this.#paramNamesOf(handler)
    if (paramNames.length !== target.args.length) {
      debug(
        '%s "%s.%s" takes %d args, and the address gives %d',
        target.kind,
        target.resource,
        target.name,
        paramNames.length,
        target.args.length
      )
      return null
    }

    return handler
  }

  /**
   * Asks the resolver for the handler of a target, by its kind.
   */
  async #lookup(target: CallTarget): Promise<Handler | null> {
    if (target.kind === 'view') {
      return this.#resolver.view({
        resource: target.resource,
        view: target.name,
        args: target.args,
      })
    }
    if (target.kind === 'zone') {
      return this.#resolver.zone({
        resource: target.resource,
        zone: target.name,
        args: target.args,
      })
    }
    return this.#resolver.action({
      resource: target.resource,
      action: target.name,
      args: target.args,
    })
  }

  /**
   * Runs the handler of a target with its input. It gives the `404` and the
   * `401` before the handler runs, and fills `ctx.args` and `ctx.params`.
   */
  async #call(ctx: Context, target: CallTarget, input: unknown): Promise<CallResult> {
    const handler = await this.#find(target)

    /**
     * The address is not known, or the count of its args differs
     */
    if (handler === null) {
      debug('%s "%s.%s" gives status 404', target.kind, target.resource, target.name)
      return this.#error(404, `Unknown ${target.kind} "${target.resource}.${target.name}"`)
    }

    /**
     * A private view, zone or action runs only for a call with a user
     */
    const isRefused = handler.isPublic !== true && ctx.user === undefined
    if (isRefused) {
      debug(
        '%s "%s.%s" is private and the call has no user, status 401',
        target.kind,
        target.resource,
        target.name
      )
      return this.#error(401, UNAUTHENTICATED_MESSAGES[target.kind])
    }

    ctx.args = target.args
    ctx.params = this.#paramsOf(handler, target.args)
    return await handler.call(ctx, input)
  }

  /**
   * The values of the args by the names of the params of the handler. The
   * count of the args is the count of the params. The object has no
   * prototype, so a param such as `__proto__` keeps its value, and a name
   * that the handler does not declare, such as `constructor`, gives
   * `undefined`.
   */
  #paramsOf(handler: Handler, args: string[]): Record<string, string> {
    const params = Object.create(null) as Record<string, string>
    const paramNames = this.#paramNamesOf(handler)
    args.forEach((value, index) => {
      const name = paramNames[index]

      /**
       * `#find` checked the count, so each arg has a name
       */
      if (name !== undefined) {
        params[name] = value
      }
    })
    return params
  }
}
