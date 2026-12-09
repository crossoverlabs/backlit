/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import MiddlewareStack from '@poppinss/middleware'

import type { Context } from './context.ts'
import type { CallResult, Middleware } from './types.ts'

/**
 * Runs a list of middleware in its order, then the last step, such as an
 * entry point of `App`. Each integration makes one runner with its own list.
 *
 * A middleware that is in the list twice runs once, at its first place.
 *
 * ```ts
 * const runner = new MiddlewareRunner([auth, guestsToLogin])
 * const result = await runner.run(ctx, () => app.renderView(ctx, address))
 * ```
 */
export class MiddlewareRunner {
  #stack = new MiddlewareStack<Middleware>()

  constructor(middleware: Middleware[]) {
    for (const handler of middleware) {
      this.#stack.add(handler)
    }
    this.#stack.freeze()
  }

  /**
   * Runs the chain for one call, and gives the result that the first
   * middleware returns. With no middleware, it gives the result of `last`.
   */
  async run(ctx: Context, last: () => Promise<CallResult>): Promise<CallResult> {
    /**
     * `@poppinss/middleware` returns the result of the chain, and `next()`
     * returns the result of the rest of the chain. Its declarations type the
     * result as `Promise<void>` and `any`, so this method gives the type.
     */
    const result: unknown = await this.#stack
      .runner()
      .finalHandler(last)
      .run((handler, next) => handler(ctx, next))
    return result as CallResult
  }
}
