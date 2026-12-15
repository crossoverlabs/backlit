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
 * Makes a ready `Context` in a test, so that a test gives only the values
 * that it needs. With no values, it makes the context of a call to the view
 * `posts.index` over the Backlit protocol, that is not public, with no user,
 * and with `http` from `HttpDataFactory`. Each `create()` makes new objects.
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
   * The values that the test gave, which replace the defaults
   */
  #values: Partial<ConstructorParameters<typeof Context>[0]> = {}

  /**
   * Gives values of the call, in place of the defaults. A later call
   * replaces the values of the same keys, and keeps the other keys.
   *
   * @param values - Any part of what the constructor of `Context` takes
   *
   * @example
   * ```ts
   * const factory = new ContextFactory().merge({ resource: 'invoices', isPublic: true })
   * ```
   */
  merge(values: Partial<ConstructorParameters<typeof Context>[0]>): this {
    this.#values = { ...this.#values, ...values }
    return this
  }

  /**
   * Makes the `Context`, with the values of `merge` over the defaults.
   *
   * @example
   * ```ts
   * const ctx = new ContextFactory().create()
   * ```
   */
  create(): Context {
    /**
     * A call never has both `http` and `stdio`, so a context with `stdio`
     * gets no default `http`
     */
    const transport =
      this.#values.stdio === undefined ? { http: new HttpDataFactory().create() } : {}

    return new Context({
      protocol: 'backlit',
      kind: 'view',
      resource: 'posts',
      name: 'index',
      isPublic: false,
      ...transport,
      ...this.#values,
    })
  }
}
