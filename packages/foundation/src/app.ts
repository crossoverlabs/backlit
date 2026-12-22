/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Manifest } from '@usebacklit/protocol'

import type { Context } from './context.ts'
import { createErrorResponse } from './create_error_response.ts'
import debug from './debug.ts'
import type {
  AdapterContract,
  AppOptions,
  DefectReporter,
  HandlerAddress,
  HandlerResult,
  ResolvedHandler,
  ResolverContract,
} from './types.ts'

/**
 * Authentication error messages by handler kind.
 */
const UNAUTHENTICATED_MESSAGES = {
  view: 'Sign in to see this view',
  zone: 'Sign in to see this zone',
  action: 'Sign in to run this action',
} as const

/**
 * An integration uses `App` to resolve and execute views, zones and actions.
 * The integration resolves an address with `resolve`, builds a `Context`,
 * runs its middleware and calls `execute` on the resolved handler.
 *
 * @example
 * ```ts
 * const app = new App(resolver, { manifest })
 * app.mount(adonisjs(router, { middleware }))
 *
 * const resolved = await app.resolve({
 *   kind: 'view',
 *   resource: 'invoices',
 *   name: 'show',
 *   args: ['7'],
 * })
 * if (resolved !== null) {
 *   const result = await resolved.execute(ctx)
 * }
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
   * Callback that receives defects reported on each request
   */
  #onDefect: DefectReporter | undefined

  /**
   * @param resolver - Finds the handler for each address
   * @param options - Optional client manifest and defect reporter
   *
   * @example
   * ```ts
   * const app = new App(resolver, { manifest, onDefect })
   * ```
   */
  constructor(resolver: ResolverContract, options: AppOptions = {}) {
    this.#resolver = resolver
    this.#manifest = options.manifest
    // beacon-allow server-api-design: "Check at run time the config that the consumer gives when it sets up the package" — @usebacklit/foundation is an internal server core package without @poppinss/exception; TypeScript types and @usebacklit/sdk own consumer config validation.
    this.#onDefect = options.onDefect
    debug(
      'app created %s, %s',
      this.#manifest === undefined ? 'with no manifest' : 'with a manifest',
      this.#onDefect === undefined ? 'with default defect reporter' : 'with custom defect reporter'
    )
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
   * has no manifest. Reading the manifest does not run a handler.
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
   * Return the defect reporter configured for the app, or `undefined` if none
   * was given.
   *
   * @example
   * ```ts
   * const onDefect = app.getDefectReporter()
   * ```
   */
  // beacon-allow server-api-design: "Return null from a lookup that finds nothing, not undefined" — getDefectReporter returns the optional AppOptions.onDefect callback for integrations forwarding it to Context({ onDefect }), matching the optional property type instead of converting undefined to null and back.
  getDefectReporter(): DefectReporter | undefined {
    return this.#onDefect
  }

  /**
   * Resolve an address to an executable handler, or return `null` when unknown.
   * This check never runs the handler. Calling `execute` on the returned
   * handler returns 401 when it is private and `ctx.user` is missing.
   *
   * @param address - The handler kind, resource, name and arguments
   *
   * @example
   * ```ts
   * const resolved = await app.resolve({
   *   kind: 'view',
   *   resource: 'invoices',
   *   name: 'show',
   *   args: ['7'],
   * })
   * ```
   */
  async resolve(address: HandlerAddress): Promise<ResolvedHandler | null> {
    const handler = await this.#resolver.resolve(address)
    if (handler === null) {
      debug('unknown %s "%s.%s"', address.kind, address.resource, address.name)
      return null
    }

    /**
     * Require a literal boolean so a string such as `'false'` cannot expose a private handler.
     */
    const isPublic = handler.isPublic === true

    return {
      isPublic,
      execute: async (ctx: Context, input?: unknown): Promise<HandlerResult> => {
        if (!isPublic && ctx.user === undefined) {
          debug(
            'private %s "%s.%s" requires authentication (401)',
            address.kind,
            address.resource,
            address.name
          )
          return createErrorResponse(401, UNAUTHENTICATED_MESSAGES[address.kind])
        }

        return await handler.execute(ctx, input)
      },
    }
  }
}
