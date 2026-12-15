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

import { error, readAll, refresh, streamOf, success, toServerError } from './helpers/calls.ts'
import { FakeResolver } from './helpers/fake_resolver.ts'
import { ContextFactory } from '../src/factories/main.ts'
import { App, isStream, MiddlewareRunner } from '../src/main.ts'
import type { ErrorHandler, Middleware } from '../src/types.ts'

test.group('MiddlewareRunner', () => {
  test('run the list in its order, then the last step', async ({ assert }) => {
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

  test('run a middleware that is in the list twice once, at its first place', async ({
    assert,
  }) => {
    const stack: string[] = []
    const a: Middleware = async (_ctx, next) => {
      stack.push('a')
      return next()
    }
    const b: Middleware = async (_ctx, next) => {
      stack.push('b')
      return next()
    }

    await new MiddlewareRunner([a, b, a], toServerError).run(
      new ContextFactory().create(),
      async () => {
        stack.push('last')
        return success()
      }
    )

    assert.deepEqual(stack, ['a', 'b', 'last'])
  })

  test('give the result of the last step when the list is empty', async ({ assert }) => {
    const result = await new MiddlewareRunner([], toServerError).run(
      new ContextFactory().create(),
      async () => refresh()
    )

    assert.deepEqual(result, refresh())
  })

  test('give the value that a middleware adds to the context to the entry point', async ({
    assert,
  }) => {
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

  test('give the response of a middleware that does not call next', async ({ assert }) => {
    let lastRan = false
    const guard: Middleware = async () => error(403, 'Forbidden')

    const result = await new MiddlewareRunner([guard], toServerError).run(
      new ContextFactory().create(),
      async () => {
        lastRan = true
        return success()
      }
    )

    assert.deepEqual(result, error(403, 'Forbidden'))
    assert.isFalse(lastRan)
  })

  test('give the result that a middleware returns in place of the result of next', async ({
    assert,
  }) => {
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

  test('give the stream that a middleware wraps', async ({ assert }) => {
    let counted = 0
    const countResponses: Middleware = async (_ctx, next) => {
      const result = await next()
      if (!isStream(result)) {
        return result
      }
      return (async function* (): AsyncIterable<BacklitResponse> {
        for await (const response of result) {
          counted++
          yield response
        }
      })()
    }

    const result = await new MiddlewareRunner([countResponses], toServerError).run(
      new ContextFactory().create(),
      async () => streamOf(success(), refresh())
    )

    assert.isTrue(isStream(result))
    assert.deepEqual(await readAll(result), [success(), refresh()])
    assert.equal(counted, 2)
  })

  test('return undefined from a second call to next, and run the rest of the chain once', async ({
    assert,
  }) => {
    let lastRuns = 0
    let secondResult: unknown = 'not called'
    const twice: Middleware = async (_ctx, next) => {
      const result = await next()
      secondResult = next()
      return result
    }

    const result = await new MiddlewareRunner([twice], toServerError).run(
      new ContextFactory().create(),
      async () => {
        lastRuns++
        return success()
      }
    )

    assert.deepEqual(result, success())
    assert.isUndefined(secondResult)
    assert.equal(lastRuns, 1)
  })

  test('give the result of the error handler to the middleware before a middleware that throws', async ({
    assert,
  }) => {
    let received: unknown = 'not called'
    const reader: Middleware = async (_ctx, next) => {
      received = await next()
      return success()
    }
    const failing: Middleware = async () => {
      throw new Error('Database down')
    }

    const result = await new MiddlewareRunner([reader, failing], toServerError).run(
      new ContextFactory().create(),
      async () => refresh()
    )

    assert.deepEqual(received, error(500, 'Server error'))
    assert.deepEqual(result, success())
  })

  test('give the result of the error handler to the last middleware when the last step throws', async ({
    assert,
  }) => {
    let received: unknown = 'not called'
    const reader: Middleware = async (_ctx, next) => {
      received = await next()
      return success()
    }

    const result = await new MiddlewareRunner([reader], toServerError).run(
      new ContextFactory().create(),
      async () => {
        throw new Error('Database down')
      }
    )

    assert.deepEqual(received, error(500, 'Server error'))
    assert.deepEqual(result, success())
  })

  test('give the result of the error handler when the first middleware throws', async ({
    assert,
  }) => {
    const failing: Middleware = async () => {
      throw new Error('Database down')
    }

    const result = await new MiddlewareRunner([failing], toServerError).run(
      new ContextFactory().create(),
      async () => success()
    )

    assert.deepEqual(result, error(500, 'Server error'))
  })

  test('give the error and the context to the error handler', async ({ assert }) => {
    const failure = new Error('Database down')
    const ctx = new ContextFactory().create()
    let received: { error: unknown; ctx: unknown } | undefined

    await new MiddlewareRunner([], async (handlerError, handlerCtx) => {
      received = { error: handlerError, ctx: handlerCtx }
      return error(500, 'Server error')
    }).run(ctx, async () => {
      throw failure
    })

    assert.strictEqual(received?.error, failure)
    assert.strictEqual(received?.ctx, ctx)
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

  test('throw when an item of middleware is not a function', ({ assert }) => {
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
