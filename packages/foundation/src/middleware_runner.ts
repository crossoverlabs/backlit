/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'
import MiddlewareStack from '@poppinss/middleware'

import type { Context } from './context.ts'
import debug from './debug.ts'
import { isStream } from './is_stream.ts'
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
 * @example
 * ```ts
 * const runner = new MiddlewareRunner([auth, guestsToLogin], async (error, ctx) => {
 *   report(error, ctx)
 *   return { backlit: version, type: 'error', status: 500, message: 'Server error' }
 * })
 * const result = await runner.run(ctx, () => app.renderView(ctx, address))
 * ```
 */
export class MiddlewareRunner {
  /**
   * The middleware list, frozen after the constructor adds each item
   */
  #stack = new MiddlewareStack<Middleware>()

  /**
   * Turns an error of the chain into a result
   */
  #errorHandler: ErrorHandler

  /**
   * @param middleware - The middleware list, in the order that it runs
   * @param errorHandler - Turns an error of a middleware or of the last step
   *   into a result
   *
   * @example
   * ```ts
   * const runner = new MiddlewareRunner([auth], async () => serverError)
   * ```
   */
  constructor(middleware: Middleware[], errorHandler: ErrorHandler) {
    this.#assertArguments(middleware, errorHandler)
    for (const handler of middleware) {
      this.#stack.add(handler)
    }
    this.#stack.freeze()
    this.#errorHandler = errorHandler
    debug('middleware runner has %d middleware', this.#stack.all().size)
  }

  /**
   * Checks the arguments at run time, because an integration that does not
   * use TypeScript can pass any value. It throws `InvalidArgumentsException`
   * for a wrong argument.
   */
  #assertArguments(middleware: Middleware[], errorHandler: ErrorHandler): void {
    const isMiddlewareValid =
      Array.isArray(middleware) && middleware.every((handler) => typeof handler === 'function')

    /**
     * The runner runs each item of the middleware list in order
     */
    if (!isMiddlewareValid) {
      throw new InvalidArgumentsException(
        'Invalid MiddlewareRunner arguments. The "middleware" argument must be an array of functions'
      )
    }

    /**
     * The runner calls the error handler when a middleware or the last step throws
     */
    if (typeof errorHandler !== 'function') {
      throw new InvalidArgumentsException(
        'Invalid MiddlewareRunner arguments. The "errorHandler" argument must be a function'
      )
    }
  }

  /**
   * Gives the error to the error handler of the integration, and gives the
   * result that the handler turns it into.
   */
  async #handleError(error: unknown, ctx: Context): Promise<CallResult> {
    const result = await this.#errorHandler(error, ctx)

    /**
     * With the debug log off, the method skips the work of the line
     */
    if (!debug.enabled) {
      return result
    }

    /**
     * A line gives the class and the message of the error, and never the
     * error itself, because its other properties can hold the data of the
     * call. A value that is not an `Error` gives only its type.
     */
    const errorClass = error instanceof Error ? error.constructor.name : `non-error ${typeof error}`
    const errorMessage = error instanceof Error ? error.message : ''

    /**
     * A stream gives its status in its events, after the chain
     */
    if (isStream(result)) {
      debug(
        'error handler turned %s "%s" into a stream for %s "%s.%s"',
        errorClass,
        errorMessage,
        ctx.kind,
        ctx.resource,
        ctx.name
      )
      return result
    }

    debug(
      'error handler turned %s "%s" into a result for %s "%s.%s", status %d',
      errorClass,
      errorMessage,
      ctx.kind,
      ctx.resource,
      ctx.name,
      result.status
    )
    return result
  }

  /**
   * Runs the chain for one call, and gives the result that the first
   * middleware returns. With no middleware, it gives the result of `last`.
   *
   * @param ctx - The context of the call, which each middleware gets
   * @param last - The step after the last middleware, such as an entry point
   *   of `App`
   *
   * @example
   * ```ts
   * const result = await runner.run(ctx, () => app.renderView(ctx, address))
   * ```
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
      .errorHandler(async (error: unknown) => this.#handleError(error, ctx))
      .run(async (handler, next) => handler(ctx, next))
    return result as CallResult
  }
}
