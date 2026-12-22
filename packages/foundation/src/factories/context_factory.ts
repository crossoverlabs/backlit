/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { Context } from '../context.ts'
import type { CreateContextOptions } from '../types.ts'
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
  #overrides: Partial<CreateContextOptions> = {}

  /**
   * Overrides the defaults for subsequent calls to `create()`. If you
   * override the same key twice, the last value wins.
   */
  merge(values: Partial<CreateContextOptions>): this {
    this.#overrides = { ...this.#overrides, ...values }
    return this
  }

  /**
   * Creates a new `Context` with the configured overrides.
   */
  create(): Context {
    return new Context({
      kind: 'view',
      resource: 'posts',
      name: 'index',
      isPublic: false,
      http: new HttpDataFactory().create(),
      ...this.#overrides,
    })
  }
}
