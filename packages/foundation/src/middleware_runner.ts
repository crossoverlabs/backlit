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
 * Each integration supplies its own middleware and error handler. The runner
 * calls middleware in registration order, then invokes the final handler.
 * If a function appears more than once, it runs only at its first position.
 *
 * If a step throws, the preceding middleware receives the error handler’s
 * result from `next()`. Errors that occur while reading a stream happen
 * after the middleware returns, so the integration handles them separately.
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
   * @param errorHandler - Converts errors from middleware or the final handler into a result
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
    debug('registered middleware count: %d', this.#stack.all().size)
  }

  /**
   * Validate middleware and the error handler at runtime for callers that
   * bypass TypeScript. Invalid arguments throw `InvalidArgumentsException`.
   */
  #assertArguments(middleware: Middleware[], errorHandler: ErrorHandler): void {
    const isMiddlewareValid =
      Array.isArray(middleware) && middleware.every((handler) => typeof handler === 'function')

    /**
     * Every entry must be callable.
     */
    if (!isMiddlewareValid) {
      throw new InvalidArgumentsException(
        'Invalid MiddlewareRunner arguments. The "middleware" argument must be an array of functions'
      )
    }

    /**
     * Middleware and the final handler share one error handler.
     */
    if (typeof errorHandler !== 'function') {
      throw new InvalidArgumentsException(
        'Invalid MiddlewareRunner arguments. The "errorHandler" argument must be a function'
      )
    }
  }

  /**
   * Let the integration turn the error into a response or stream.
   */
  async #handleError(error: unknown, ctx: Context): Promise<CallResult> {
    const result = await this.#errorHandler(error, ctx)

    /**
     * Avoid inspecting the error unless debug logging is enabled.
     */
    if (!debug.enabled) {
      return result
    }

    /**
     * Log only the error class and message. Other properties may contain
     * request data. For thrown values that are not errors, log only the type.
     */
    const errorClass = error instanceof Error ? error.constructor.name : `non-error ${typeof error}`
    const errorMessage = error instanceof Error ? error.message : ''

    /**
     * The stream status is only available when the consumer reads the events.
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
   * Return the result of the first middleware function. If the list is empty,
   * return the result of the final handler.
   *
   * @param ctx - Context shared by all middleware
   * @param finalHandler - Function to run after all middleware calls `next()`
   *
   * @example
   * ```ts
   * const result = await runner.run(ctx, () => app.renderView(ctx, address))
   * ```
   */
  async run(ctx: Context, finalHandler: () => Promise<CallResult>): Promise<CallResult> {
    /**
     * The library types the result as `Promise<void>` or `any`, but each
     * `next()` resolves to the result of the remaining steps.
     *
     * Keep both callbacks async so the runner catches synchronous throws
     * at the same step as rejected promises.
     */
    const result: unknown = await this.#stack
      .runner()
      .finalHandler(async () => finalHandler())
      .errorHandler(async (error: unknown) => this.#handleError(error, ctx))
      .run(async (handler, next) => handler(ctx, next))
    return result as CallResult
  }
}
