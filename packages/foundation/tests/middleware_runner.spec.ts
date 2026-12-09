/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { BacklitResponse } from '@usebacklit/protocol'

import { error, makeContext, readAll, refresh, streamOf, success } from './helpers/calls.ts'
import { FakeResolver } from './helpers/resolver.ts'
import { App, isStream, MiddlewareRunner, type Middleware } from '../src/main.ts'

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

    await new MiddlewareRunner([first, second]).run(makeContext(), async () => {
      steps.push('last')
      return success()
    })

    assert.deepEqual(steps, ['first', 'second', 'last'])
  })

  test('give the result of the last step when the list is empty', async ({ assert }) => {
    const result = await new MiddlewareRunner([]).run(makeContext(), async () => refresh())

    assert.deepEqual(result, refresh())
  })

  test('give the value that a middleware adds to the context to the entry point', async ({
    assert,
  }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { public: false, call: async () => success() }
    )
    const app = new App(resolver)
    const auth: Middleware = async (ctx, next) => {
      ctx.user = { id: 1 }
      return next()
    }
    const ctx = makeContext()

    const result = await new MiddlewareRunner([auth]).run(ctx, () =>
      app.renderView(ctx, { resource: 'invoices', view: 'index' })
    )

    assert.deepEqual(result, success())
  })

  test('give the response of a middleware that does not call next', async ({ assert }) => {
    let lastRan = false
    const guard: Middleware = async () => error(403, 'Forbidden')

    const result = await new MiddlewareRunner([guard]).run(makeContext(), async () => {
      lastRan = true
      return success()
    })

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

    const result = await new MiddlewareRunner([guestsToLogin]).run(makeContext(), async () =>
      error(401, 'Sign in to see this view')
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

    const result = await new MiddlewareRunner([countResponses]).run(makeContext(), async () =>
      streamOf(success(), refresh())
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

    const result = await new MiddlewareRunner([twice]).run(makeContext(), async () => {
      lastRuns++
      return success()
    })

    assert.deepEqual(result, success())
    assert.isUndefined(secondResult)
    assert.equal(lastRuns, 1)
  })
})
