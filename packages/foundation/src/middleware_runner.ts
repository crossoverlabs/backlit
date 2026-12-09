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
import type { CallResult, ErrorHandler, Middleware } from './types.ts'

/**
 * Runs a list of middleware in its order, then the last step, such as an
 * entry point of `App`. Each integration makes one runner with its own list
 * and its own error handler.
 *
 * A middleware that is in the list twice runs once, at its first place.
 *
 * When a middleware or the last step throws, the error handler turns the
 * error into a result. The middleware before the failed step gets that result
 * from `next()`, and the chain continues to the start. An error that a stream
 * throws while it is read comes after the chain, and the integration handles
 * it.
 *
 * ```ts
 * const runner = new MiddlewareRunner([auth, guestsToLogin], async (error, ctx) => {
 *   report(error, ctx)
 *   return { backlit: version, type: 'error', status: 500, message: 'Server error' }
 * })
 * const result = await runner.run(ctx, () => app.renderView(ctx, address))
 * ```
 */
export class MiddlewareRunner {
  #stack = new MiddlewareStack<Middleware>()
  #errorHandler: ErrorHandler

  constructor(middleware: Middleware[], errorHandler: ErrorHandler) {
    for (const handler of middleware) {
      this.#stack.add(handler)
    }
    this.#stack.freeze()
    this.#errorHandler = errorHandler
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
     *
     * The final handler and the executor are async, so that an error that a
     * step throws before it returns a promise reaches the error handler at
     * the level of that step.
     */
    const result: unknown = await this.#stack
      .runner()
      .finalHandler(async () => last())
      .errorHandler(async (error: unknown) => this.#errorHandler(error, ctx))
      .run(async (handler, next) => handler(ctx, next))
    return result as CallResult
  }
}
