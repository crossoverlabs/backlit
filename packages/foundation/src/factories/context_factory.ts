/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { Context } from '../context.ts'
import { HttpDataFactory } from './http_data_factory.ts'

/**
 * Create a fresh `Context` for each test. By default, it represents an HTTP
 * request for the private `posts.index` view without a signed-in user.
 *
 * @example
 * ```ts
 * import { ContextFactory } from '@usebacklit/sdk/factories'
 *
 * const ctx = new ContextFactory()
 *   .merge({ kind: 'action', name: 'publish', user: { id: 1 } })
 *   .create()
 * ```
 */
export class ContextFactory {
  /**
   * Overrides to apply to each new instance.
   */
  #overrides: Partial<ConstructorParameters<typeof Context>[0]> = {}

  /**
   * Overrides the defaults for subsequent calls to `create()`. If you
   * override the same key twice, the last value wins.
   *
   * @param values - Options to pass to the `Context` constructor
   *
   * @example
   * ```ts
   * const factory = new ContextFactory().merge({ resource: 'invoices', isPublic: true })
   * ```
   */
  merge(values: Partial<ConstructorParameters<typeof Context>[0]>): this {
    this.#overrides = { ...this.#overrides, ...values }
    return this
  }

  /**
   * Creates a new `Context` with the configured overrides.
   *
   * @example
   * ```ts
   * const ctx = new ContextFactory().create()
   * ```
   */
  create(): Context {
    /**
     * Skip the default HTTP request for calls over stdio.
     */
    const defaultTransport =
      this.#overrides.stdio === undefined ? { http: new HttpDataFactory().create() } : {}

    return new Context({
      protocol: 'backlit',
      kind: 'view',
      resource: 'posts',
      name: 'index',
      isPublic: false,
      ...defaultTransport,
      ...this.#overrides,
    })
  }
}
