/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import { InvalidArgumentsException } from '@poppinss/exception'
import type { BacklitResponse } from '@usebacklit/protocol'

import { error, refresh, streamOf, success, toServerError } from './helpers/calls.ts'
import { collectStream } from './helpers/collect_stream.ts'
import { ContextFactory, FakeResolver } from '../src/factories/main.ts'
import { App, isStream, MiddlewareRunner } from '../src/main.ts'
import type { ErrorHandler, Middleware } from '../src/types.ts'

test.group('MiddlewareRunner', () => {
  test('run middleware in registration order before the handler', async ({ assert }) => {
    const steps: string[] = []
    const first: Middleware = async (_ctx, next) => {
      steps.push('first')
      return next()
    }
    const second: Middleware = async (_ctx, next) => {
      steps.push('second')
      return next()
    }

    await new MiddlewareRunner([first, second], toServerError).run(
      new ContextFactory().create(),
      async () => {
        steps.push('last')
        return success()
      }
    )

    assert.deepEqual(steps, ['first', 'second', 'last'])
  })

  test('run repeated middleware only at its first position in the chain', async ({ assert }) => {
    const stack: string[] = []
    const repeatedMiddleware: Middleware = async (_ctx, next) => {
      stack.push('repeated')
      return next()
    }
    const otherMiddleware: Middleware = async (_ctx, next) => {
      stack.push('other')
      return next()
    }

    await new MiddlewareRunner(
      [repeatedMiddleware, otherMiddleware, repeatedMiddleware],
      toServerError
    ).run(new ContextFactory().create(), async () => {
      stack.push('last')
      return success()
    })

    assert.deepEqual(stack, ['repeated', 'other', 'last'])
  })

  test('return the handler result when no middleware is registered', async ({ assert }) => {
    const result = await new MiddlewareRunner([], toServerError).run(
      new ContextFactory().create(),
      async () => refresh()
    )

    assert.deepEqual(result, refresh())
  })

  test('pass context changes from middleware to the handler', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: false, call: async () => success() }
    )
    const app = new App(resolver)
    const auth: Middleware = async (ctx, next) => {
      ctx.user = { id: 1 }
      return next()
    }
    const ctx = new ContextFactory().create()

    const result = await new MiddlewareRunner([auth], toServerError).run(ctx, () =>
      app.renderView(ctx, { resource: 'invoices', view: 'index', args: [] })
    )

    assert.deepEqual(result, success())
  })

  test('skip the handler when middleware returns without calling next', async ({ assert }) => {
    let hasHandlerRun = false
    const guard: Middleware = async () => error(403, 'Forbidden')

    const result = await new MiddlewareRunner([guard], toServerError).run(
      new ContextFactory().create(),
      async () => {
        hasHandlerRun = true
        return success()
      }
    )

    assert.deepEqual(result, error(403, 'Forbidden'))
    assert.isFalse(hasHandlerRun)
  })

  test('let middleware replace the result of next', async ({ assert }) => {
    const guestsToLogin: Middleware = async (_ctx, next) => {
      const result = await next()
      if (!isStream(result) && result.status === 401) {
        return {
          backlit: result.backlit,
          type: 'redirect',
          status: 200,
          to: { resource: 'auth', view: 'login' },
        }
      }
      return result
    }

    const result = await new MiddlewareRunner([guestsToLogin], toServerError).run(
      new ContextFactory().create(),
      async () => error(401, 'Sign in to see this view')
    )

    assert.deepEqual(result, {
      backlit: success().backlit,
      type: 'redirect',
      status: 200,
      to: { resource: 'auth', view: 'login' },
    })
  })

  test('return the stream wrapped by middleware', async ({ assert }) => {
    let responseCount = 0
    const countResponses: Middleware = async (_ctx, next) => {
      const result = await next()
      if (!isStream(result)) {
        return result
      }
      return (async function* (): AsyncIterable<BacklitResponse> {
        for await (const response of result) {
          responseCount++
          yield response
        }
      })()
    }

    const result = await new MiddlewareRunner([countResponses], toServerError).run(
      new ContextFactory().create(),
      async () => streamOf(success(), refresh())
    )

    if (!isStream(result)) {
      return assert.fail('Expected a response stream')
    }
    assert.deepEqual(await collectStream(result), [success(), refresh()])
    assert.equal(responseCount, 2)
  })

  test('return undefined on a second call to next without repeating the remaining steps', async ({
    assert,
  }) => {
    let handlerCallCount = 0
    let secondResult: unknown = 'not called'
    const callNextTwice: Middleware = async (_ctx, next) => {
      const result = await next()
      secondResult = next()
      return result
    }

    const result = await new MiddlewareRunner([callNextTwice], toServerError).run(
      new ContextFactory().create(),
      async () => {
        handlerCallCount++
        return success()
      }
    )

    assert.deepEqual(result, success())
    assert.isUndefined(secondResult)
    assert.equal(handlerCallCount, 1)
  })

  test('pass the error response back to the middleware that called next', async ({ assert }) => {
    let nextResult: unknown = 'not called'
    const captureNextResult: Middleware = async (_ctx, next) => {
      nextResult = await next()
      return success()
    }
    const failing: Middleware = async () => {
      throw new Error('Database down')
    }

    const result = await new MiddlewareRunner([captureNextResult, failing], toServerError).run(
      new ContextFactory().create(),
      async () => refresh()
    )

    assert.deepEqual(nextResult, error(500, 'Server error'))
    assert.deepEqual(result, success())
  })

  test('return the error response to the last middleware when the handler throws', async ({
    assert,
  }) => {
    let nextResult: unknown = 'not called'
    const captureNextResult: Middleware = async (_ctx, next) => {
      nextResult = await next()
      return success()
    }

    const result = await new MiddlewareRunner([captureNextResult], toServerError).run(
      new ContextFactory().create(),
      async () => {
        throw new Error('Database down')
      }
    )

    assert.deepEqual(nextResult, error(500, 'Server error'))
    assert.deepEqual(result, success())
  })

  test('return the error response when the first middleware throws', async ({ assert }) => {
    const failing: Middleware = async () => {
      throw new Error('Database down')
    }

    const result = await new MiddlewareRunner([failing], toServerError).run(
      new ContextFactory().create(),
      async () => success()
    )

    assert.deepEqual(result, error(500, 'Server error'))
  })

  test('pass the error and context to the error handler', async ({ assert }) => {
    const failure = new Error('Database down')
    const ctx = new ContextFactory().create()
    let errorHandlerArgs: { error: unknown; ctx: unknown } | undefined

    await new MiddlewareRunner([], async (handlerError, handlerCtx) => {
      errorHandlerArgs = { error: handlerError, ctx: handlerCtx }
      return error(500, 'Server error')
    }).run(ctx, async () => {
      throw failure
    })

    assert.strictEqual(errorHandlerArgs?.error, failure)
    assert.strictEqual(errorHandlerArgs?.ctx, ctx)
  })
})

test.group('MiddlewareRunner | arguments', () => {
  test('throw when middleware is not an array', ({ assert }) => {
    assert.plan(2)
    try {
      new MiddlewareRunner((async () => success()) as unknown as Middleware[], toServerError)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid MiddlewareRunner arguments. The "middleware" argument must be an array of functions'
      )
    }
  })

  test('throw when middleware is null', ({ assert }) => {
    assert.plan(2)
    try {
      new MiddlewareRunner(null as unknown as Middleware[], toServerError)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid MiddlewareRunner arguments. The "middleware" argument must be an array of functions'
      )
    }
  })

  test('throw when a middleware entry is not a function', ({ assert }) => {
    assert.plan(2)
    try {
      new MiddlewareRunner(
        [
          async (_ctx: unknown, next: () => Promise<unknown>) => next(),
          'auth',
        ] as unknown as Middleware[],
        toServerError
      )
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid MiddlewareRunner arguments. The "middleware" argument must be an array of functions'
      )
    }
  })

  test('throw when errorHandler is not a function', ({ assert }) => {
    assert.plan(2)
    try {
      new MiddlewareRunner([], 'log' as unknown as ErrorHandler)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid MiddlewareRunner arguments. The "errorHandler" argument must be a function'
      )
    }
  })
})
