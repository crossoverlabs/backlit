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

import { error, refresh, streamOf, success } from './helpers/calls.ts'
import {
  makeHttpRequest,
  makeHttpRequestWithFailingBody,
  readEvents,
  sseEvent,
} from './helpers/http.ts'
import { FailingResolver, FakeResolver } from './helpers/resolver.ts'
import { App, Context, HttpKernel } from '../src/main.ts'
import type { HttpKernelOptions, Middleware } from '../src/types.ts'

test.group('HttpKernel | entry points', () => {
  test('call the view with the protocol, the address and ctx.http', async ({ assert }) => {
    const seen: Context[] = []
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: true,
        call: async (ctx) => {
          seen.push(ctx)
          return success()
        },
      }
    )
    const { http } = makeHttpRequest()

    await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
    })

    assert.lengthOf(seen, 1)
    assert.instanceOf(seen[0], Context)
    assert.equal(seen[0]?.protocol, 'backlit')
    assert.equal(seen[0]?.kind, 'view')
    assert.equal(seen[0]?.resource, 'invoices')
    assert.equal(seen[0]?.name, 'index')
    assert.isTrue(seen[0]?.isPublic)
    assert.strictEqual(seen[0]?.http, http)
  })

  test('call the action with ctx.http and the JSON body as its input', async ({ assert }) => {
    const calls: { ctx: Context; input: unknown }[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'update' },
      {
        isPublic: true,
        call: async (ctx, input) => {
          calls.push({ ctx, input })
          return refresh()
        },
      }
    )
    const { http } = makeHttpRequest({
      method: 'POST',
      body: '{"amount":10}',
      contentType: 'application/json; charset=utf-8',
    })

    await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
    })

    assert.lengthOf(calls, 1)
    assert.equal(calls[0]?.ctx.protocol, 'backlit')
    assert.equal(calls[0]?.ctx.kind, 'action')
    assert.strictEqual(calls[0]?.ctx.http, http)
    assert.deepEqual(calls[0]?.input, { amount: 10 })
  })

  test('give the action the object of a {contentType} body, as the framework parsed it')
    .with([
      { contentType: 'application/x-www-form-urlencoded', body: 'amount=10' },
      {
        contentType: 'multipart/form-data; boundary=b',
        body: '--b\r\nContent-Disposition: form-data; name="amount"\r\n\r\n10\r\n--b--\r\n',
      },
    ])
    .run(async ({ assert }, { contentType, body }) => {
      const inputs: unknown[] = []
      const resolver = new FakeResolver().addAction(
        { resource: 'invoices', action: 'update' },
        {
          isPublic: true,
          call: async (_ctx, input) => {
            inputs.push(input)
            return refresh()
          },
        }
      )
      const { http } = makeHttpRequest({ method: 'POST', body, contentType })

      await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
        kind: 'action',
        resource: 'invoices',
        name: 'update',
      })

      assert.deepEqual(inputs, [{ amount: '10' }])
    })

  test('give the action what the body method gives for a body of another content type', async ({
    assert,
  }) => {
    const inputs: unknown[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'update' },
      {
        isPublic: true,
        call: async (_ctx, input) => {
          inputs.push(input)
          return refresh()
        },
      }
    )
    const { http, bodyparser } = makeHttpRequest({
      method: 'POST',
      body: 'amount',
      contentType: 'text/plain',
    })

    await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
    })

    assert.deepEqual(inputs, ['amount'])
    assert.equal(bodyparser.reads, 1)
  })

  test('give the action the same body from ctx.http.body() as its input, with one read', async ({
    assert,
  }) => {
    const reads: { input: unknown; body: unknown }[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'update' },
      {
        isPublic: true,
        call: async (ctx, input) => {
          reads.push({ input, body: await ctx.http?.body() })
          return refresh()
        },
      }
    )
    const { http, bodyparser } = makeHttpRequest({
      method: 'POST',
      body: '{"amount":10}',
      contentType: 'application/json',
    })

    await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
    })

    assert.lengthOf(reads, 1)
    assert.strictEqual(reads[0]?.body, reads[0]?.input)
    assert.equal(bodyparser.reads, 1)
  })

  test('read no body for a view', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => success() }
    )
    const { http, bodyparser } = makeHttpRequest({ body: '{', contentType: 'application/json' })

    const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
    })

    assert.equal(reply.status, 200)
    assert.equal(bodyparser.reads, 0)
  })

  test('run the middleware list in its order, then the entry point', async ({ assert }) => {
    const steps: string[] = []
    const first: Middleware = async (_ctx, next) => {
      steps.push('first')
      return next()
    }
    const second: Middleware = async (_ctx, next) => {
      steps.push('second')
      return next()
    }
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: true,
        call: async () => {
          steps.push('view')
          return success()
        },
      }
    )

    await new HttpKernel(new App(resolver), {
      middleware: [first, second],
      onError: () => {},
    }).handle(makeHttpRequest().http, { kind: 'view', resource: 'invoices', name: 'index' })

    assert.deepEqual(steps, ['first', 'second', 'view'])
  })

  test('give the user that a middleware sets to the check of a private view', async ({
    assert,
  }) => {
    const auth: Middleware = async (ctx, next) => {
      if (ctx.http?.cookies.get('session') === 'abc') {
        ctx.user = { id: 1 }
      }
      return next()
    }
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: false, call: async () => success() }
    )
    const kernel = new HttpKernel(new App(resolver), { middleware: [auth], onError: () => {} })
    const address = { kind: 'view', resource: 'invoices', name: 'index' } as const

    const signedIn = await kernel.handle(
      makeHttpRequest({ cookies: { session: 'abc' } }).http,
      address
    )
    const guest = await kernel.handle(makeHttpRequest().http, address)

    assert.equal(signedIn.status, 200)
    assert.equal(guest.status, 401)
  })
})

test.group('HttpKernel | unknown address', () => {
  test('give an error response with status 404 for an unknown {kind}, and run no middleware')
    .with([{ kind: 'view' as const }, { kind: 'action' as const }])
    .run(async ({ assert }, { kind }) => {
      let ran = false
      const middleware: Middleware = async (_ctx, next) => {
        ran = true
        return next()
      }

      const reply = await new HttpKernel(new App(new FakeResolver()), {
        middleware: [middleware],
        onError: () => {},
      }).handle(makeHttpRequest({ method: 'POST' }).http, {
        kind,
        resource: 'invoices',
        name: 'missing',
      })

      assert.deepEqual(reply, {
        status: 404,
        contentType: 'application/vnd.backlit+json',
        body: JSON.stringify(error(404, `Unknown ${kind} "invoices.missing"`)),
      })
      assert.isFalse(ran)
    })

  test('give the 404 before it reads the body of an unknown action', async ({ assert }) => {
    const { http, bodyparser } = makeHttpRequest({
      method: 'POST',
      body: '{',
      contentType: 'application/json',
    })

    const reply = await new HttpKernel(new App(new FakeResolver()), { onError: () => {} }).handle(
      http,
      { kind: 'action', resource: 'invoices', name: 'missing' }
    )

    assert.equal(reply.status, 404)
    assert.equal(bodyparser.reads, 0)
  })
})

test.group('HttpKernel | replies', () => {
  test('give one response with its status, the Backlit media type and the JSON body', async ({
    assert,
  }) => {
    const response = error(422, 'The amount is too high')
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => response }
    )

    const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
      makeHttpRequest().http,
      { kind: 'view', resource: 'invoices', name: 'index' }
    )

    assert.deepEqual(reply, {
      status: 422,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify(response),
    })
  })

  test('give a stream with status 200, the SSE type and one event for each response', async ({
    assert,
  }) => {
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'import' },
      { isPublic: true, call: () => streamOf(success(), refresh()) }
    )

    const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
      makeHttpRequest({ method: 'POST' }).http,
      { kind: 'action', resource: 'invoices', name: 'import' }
    )

    assert.equal(reply.status, 200)
    assert.equal(reply.contentType, 'text/event-stream')
    assert.deepEqual(await readEvents(reply.body), [sseEvent(success()), sseEvent(refresh())])
  })
})

test.group('HttpKernel | errors', () => {
  test('give an error response with status 500 for an error from {source}, and give it to onError')
    .with([
      { source: 'a middleware', failIn: 'middleware' as const },
      { source: 'a view', failIn: 'view' as const },
      { source: 'an action', failIn: 'action' as const },
    ])
    .run(async ({ assert }, { failIn }) => {
      const failure = new TypeError('Lost the connection to the database')
      const reported: { error: unknown; ctx: Context }[] = []
      const middleware: Middleware = async (_ctx, next) => {
        if (failIn === 'middleware') {
          throw failure
        }
        return next()
      }
      const handler = {
        isPublic: true,
        call: async () => {
          throw failure
        },
      }
      const resolver = new FakeResolver()
        .addView({ resource: 'invoices', view: 'index' }, handler)
        .addAction({ resource: 'invoices', action: 'delete' }, handler)
      const { http } = makeHttpRequest({ method: 'POST' })

      const reply = await new HttpKernel(new App(resolver), {
        middleware: [middleware],
        onError: (failed, ctx) => {
          reported.push({ error: failed, ctx })
        },
      }).handle(
        http,
        failIn === 'action'
          ? { kind: 'action', resource: 'invoices', name: 'delete' }
          : { kind: 'view', resource: 'invoices', name: 'index' }
      )

      assert.deepEqual(reply, {
        status: 500,
        contentType: 'application/vnd.backlit+json',
        body: JSON.stringify(error(500, 'Server error')),
      })
      assert.lengthOf(reported, 1)
      assert.strictEqual(reported[0]?.error, failure)
      assert.strictEqual(reported[0]?.ctx.http, http)
      assert.equal(reported[0]?.ctx.resource, 'invoices')
    })

  test('end a stream that throws with an error event, and give the error to onError', async ({
    assert,
  }) => {
    const failure = new TypeError('Lost the connection to the database')
    const reported: { error: unknown; ctx: Context }[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'import' },
      {
        isPublic: true,
        call: async function* () {
          yield success()
          throw failure
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (failed, ctx) => {
        reported.push({ error: failed, ctx })
      },
    }).handle(makeHttpRequest({ method: 'POST' }).http, {
      kind: 'action',
      resource: 'invoices',
      name: 'import',
    })

    assert.equal(reply.status, 200)
    assert.deepEqual(await readEvents(reply.body), [
      sseEvent(success()),
      sseEvent(error(500, 'Server error')),
    ])
    assert.lengthOf(reported, 1)
    assert.strictEqual(reported[0]?.error, failure)
    assert.equal(reported[0]?.ctx.name, 'import')
  })

  test('give an error response with status 400 for {title}, before the middleware runs')
    .with([
      { title: 'a JSON body that is not valid', contentType: 'application/json', body: '{' },
      {
        title: 'a form data body that is not valid',
        contentType: 'multipart/form-data; boundary=b',
        body: 'not multipart',
      },
    ])
    .run(async ({ assert }, { contentType, body }) => {
      let ran = false
      const reported: unknown[] = []
      const middleware: Middleware = async (_ctx, next) => {
        ran = true
        return next()
      }
      const resolver = new FakeResolver().addAction(
        { resource: 'invoices', action: 'update' },
        { isPublic: true, call: async () => refresh() }
      )

      const reply = await new HttpKernel(new App(resolver), {
        middleware: [middleware],
        onError: (failed) => {
          reported.push(failed)
        },
      }).handle(makeHttpRequest({ method: 'POST', body, contentType }).http, {
        kind: 'action',
        resource: 'invoices',
        name: 'update',
      })

      assert.deepEqual(reply, {
        status: 400,
        contentType: 'application/vnd.backlit+json',
        body: JSON.stringify(error(400, 'Bad request')),
      })
      assert.isFalse(ran)
      assert.deepEqual(reported, [])
    })
  test('give an error response with status 500 for an error of the resolver of {target}')
    .with([
      { target: 'a view', kind: 'view' as const },
      { target: 'an action', kind: 'action' as const },
    ])
    .run(async ({ assert }, { kind }) => {
      const resolver = new FailingResolver(new Error('The resource failed to load'))

      const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
        makeHttpRequest({ method: 'POST' }).http,
        { kind, resource: 'invoices', name: 'index' }
      )

      assert.deepEqual(reply, {
        status: 500,
        contentType: 'application/vnd.backlit+json',
        body: JSON.stringify(error(500, 'Server error')),
      })
    })

  test('give an error of the resolver of {target} to onError, with a private context of the route')
    .with([
      { target: 'a view', kind: 'view' as const },
      { target: 'an action', kind: 'action' as const },
    ])
    .run(async ({ assert }, { kind }) => {
      const failure = new Error('The resource failed to load')
      const reported: { error: unknown; ctx: Context }[] = []
      const { http } = makeHttpRequest({ method: 'POST' })

      await new HttpKernel(new App(new FailingResolver(failure)), {
        onError: (failed, ctx) => {
          reported.push({ error: failed, ctx })
        },
      }).handle(http, { kind, resource: 'invoices', name: 'index' })

      assert.lengthOf(reported, 1)
      assert.strictEqual(reported[0]?.error, failure)
      assert.instanceOf(reported[0]?.ctx, Context)
      assert.equal(reported[0]?.ctx.protocol, 'backlit')
      assert.equal(reported[0]?.ctx.kind, kind)
      assert.equal(reported[0]?.ctx.resource, 'invoices')
      assert.equal(reported[0]?.ctx.name, 'index')
      assert.isFalse(reported[0]?.ctx.isPublic)
      assert.strictEqual(reported[0]?.ctx.http, http)
    })

  test('give an error response with status 500 for an error of the bodyparser that is not about the body', async ({
    assert,
  }) => {
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'update' },
      { isPublic: true, call: async () => refresh() }
    )
    const { http } = makeHttpRequestWithFailingBody(new Error('socket reset'))

    const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
    })

    assert.deepEqual(reply, {
      status: 500,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify(error(500, 'Server error')),
    })
  })

  test('give an error of the bodyparser that is not about the body to onError, with the context of the call', async ({
    assert,
  }) => {
    const failure = new RangeError('The body is larger than the limit of the framework')
    const reported: { error: unknown; ctx: Context }[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'update' },
      { isPublic: true, call: async () => refresh() }
    )
    const { http } = makeHttpRequestWithFailingBody(failure)

    await new HttpKernel(new App(resolver), {
      onError: (failed, ctx) => {
        reported.push({ error: failed, ctx })
      },
    }).handle(http, { kind: 'action', resource: 'invoices', name: 'update' })

    assert.lengthOf(reported, 1)
    assert.strictEqual(reported[0]?.error, failure)
    assert.equal(reported[0]?.ctx.name, 'update')
    assert.isTrue(reported[0]?.ctx.isPublic)
    assert.strictEqual(reported[0]?.ctx.http, http)
  })
})

test.group('HttpKernel | cookies', () => {
  test('keep a cookie that a middleware sets before the reply', async ({ assert }) => {
    const remember: Middleware = async (ctx, next) => {
      ctx.http?.cookies.set('theme', 'dark')
      return next()
    }
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => success() }
    )
    const { http, cookies } = makeHttpRequest()

    await new HttpKernel(new App(resolver), { middleware: [remember], onError: () => {} }).handle(
      http,
      { kind: 'view', resource: 'invoices', name: 'index' }
    )

    assert.equal(cookies.get('theme'), 'dark')
  })
})

test.group('HttpKernel | options', () => {
  /**
   * An app that does not use TypeScript can pass any value, so each test
   * casts the options.
   */
  const makeKernel = (options: unknown) =>
    new HttpKernel(new App(new FakeResolver()), options as HttpKernelOptions)

  test('throw when onError is not a function', ({ assert }) => {
    assert.plan(2)
    try {
      makeKernel({ onError: 'log' })
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid HttpKernel options. The "onError" option must be a function'
      )
    }
  })

  test('throw when middleware is not an array', ({ assert }) => {
    assert.plan(2)
    try {
      makeKernel({ onError: () => {}, middleware: async () => success() })
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid HttpKernel options. The "middleware" option must be an array of functions'
      )
    }
  })

  test('throw when an item of middleware is not a function', ({ assert }) => {
    assert.plan(2)
    try {
      makeKernel({ onError: () => {}, middleware: [async () => success(), 'auth'] })
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid HttpKernel options. Each item of the "middleware" option must be a function'
      )
    }
  })
})
