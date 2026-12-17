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

import { error, makeManifest, refresh, streamOf, success } from './helpers/calls.ts'
import { FailingBodyparserAdapter } from './helpers/failing_bodyparser_adapter.ts'
import { FailingResolver } from './helpers/failing_resolver.ts'
import { FakeBodyparserAdapter } from './helpers/fake_bodyparser_adapter.ts'
import { FakeCookiesAdapter } from './helpers/fake_cookies_adapter.ts'
import { FakeResolver } from './helpers/fake_resolver.ts'
import { readEvents, sseEvent } from './helpers/http_requests.ts'
import { eventNames, recordTraces } from './helpers/tracing.ts'
import { HttpDataFactory } from '../src/factories/main.ts'
import { App, Context, HttpKernel, tracingChannels } from '../src/main.ts'
import type { HttpAddress, HttpKernelOptions, Middleware } from '../src/types.ts'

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
    const http = new HttpDataFactory().create()

    await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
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
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        bodyparser: new FakeBodyparserAdapter('{"amount":10}', 'application/json; charset=utf-8'),
      })
      .create()

    await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      args: [],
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
      const http = new HttpDataFactory()
        .merge({ method: 'POST', bodyparser: new FakeBodyparserAdapter(body, contentType) })
        .create()

      await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
        kind: 'action',
        resource: 'invoices',
        name: 'update',
        args: [],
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
    const bodyparser = new FakeBodyparserAdapter('amount', 'text/plain')
    const http = new HttpDataFactory().merge({ method: 'POST', bodyparser }).create()

    await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      args: [],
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
    const bodyparser = new FakeBodyparserAdapter('{"amount":10}', 'application/json')
    const http = new HttpDataFactory().merge({ method: 'POST', bodyparser }).create()

    await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      args: [],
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
    const bodyparser = new FakeBodyparserAdapter('{', 'application/json')
    const http = new HttpDataFactory().merge({ bodyparser }).create()

    const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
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
    }).handle(new HttpDataFactory().create(), {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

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
    const address: HttpAddress = { kind: 'view', resource: 'invoices', name: 'index', args: [] }

    const signedIn = await kernel.handle(
      new HttpDataFactory().merge({ cookies: new FakeCookiesAdapter({ session: 'abc' }) }).create(),
      address
    )
    const guest = await kernel.handle(new HttpDataFactory().create(), address)

    assert.equal(signedIn.status, 200)
    assert.equal(guest.status, 401)
  })
})

test.group('HttpKernel | zones and args', () => {
  test('call the zone with its kind, its args and its params, and read no body', async ({
    assert,
  }) => {
    const seen: Context[] = []
    const resolver = new FakeResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      {
        isPublic: true,
        params: ['id'],
        call: async (ctx) => {
          seen.push(ctx)
          return success()
        },
      }
    )
    const bodyparser = new FakeBodyparserAdapter('{', 'application/json')
    const http = new HttpDataFactory().merge({ bodyparser }).create()

    const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      args: ['7'],
    })

    assert.equal(reply.status, 200)
    assert.equal(bodyparser.reads, 0)
    assert.lengthOf(seen, 1)
    assert.equal(seen[0]?.kind, 'zone')
    assert.equal(seen[0]?.name, 'payments')
    assert.deepEqual(seen[0]?.args, ['7'])
    assert.deepEqual(seen[0]?.params, { id: '7' })
    assert.strictEqual(seen[0]?.http, http)
  })

  test('call the action with its params and the body as its input', async ({ assert }) => {
    const calls: { params: Record<string, string>; input: unknown }[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'approve' },
      {
        isPublic: true,
        params: ['id'],
        call: async (ctx, input) => {
          calls.push({ params: ctx.params, input })
          return refresh()
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        bodyparser: new FakeBodyparserAdapter('{"note":"Paid"}', 'application/json'),
      })
      .create()

    await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: ['7'],
    })

    assert.deepEqual(calls, [{ params: { id: '7' }, input: { note: 'Paid' } }])
  })

  test('give the args of the route to the middleware', async ({ assert }) => {
    const seen: string[][] = []
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'show' },
      { isPublic: true, params: ['id'], call: async () => success() }
    )
    const middleware: Middleware = async (ctx, next) => {
      seen.push(ctx.args)
      return next()
    }

    await new HttpKernel(new App(resolver), { middleware: [middleware], onError: () => {} }).handle(
      new HttpDataFactory().create(),
      { kind: 'view', resource: 'invoices', name: 'show', args: ['7'] }
    )

    assert.deepEqual(seen, [['7']])
  })
})

test.group('HttpKernel | manifest', () => {
  test('give the manifest with status 200 and the Backlit media type', ({ assert }) => {
    const manifest = makeManifest()
    const kernel = new HttpKernel(new App(new FakeResolver(), { manifest }), {
      onError: () => {},
    })

    assert.deepEqual(kernel.manifest(), {
      status: 200,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify(manifest),
    })
  })

  test('give an error response with status 404 when the app has no manifest', ({ assert }) => {
    const kernel = new HttpKernel(new App(new FakeResolver()), { onError: () => {} })

    assert.deepEqual(kernel.manifest(), {
      status: 404,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify(error(404, 'No manifest')),
    })
  })

  test('give the manifest with no middleware of the list and no resolver', ({ assert }) => {
    const stack: string[] = []
    const refuse: Middleware = async () => {
      stack.push('middleware')
      return error(401, 'Sign in')
    }
    const resolver = new FakeResolver()
    const app = new App(resolver, { manifest: makeManifest() })

    const reply = new HttpKernel(app, { middleware: [refuse], onError: () => {} }).manifest()

    assert.equal(reply.status, 200)
    assert.deepEqual(stack, [])
    assert.equal(resolver.lookupCount, 0)
  })
})

test.group('HttpKernel | unknown address', () => {
  test('give an error response with status 404 for an unknown {kind}, and run no middleware')
    .with([{ kind: 'view' as const }, { kind: 'zone' as const }, { kind: 'action' as const }])
    .run(async ({ assert }, { kind }) => {
      let ran = false
      const middleware: Middleware = async (_ctx, next) => {
        ran = true
        return next()
      }

      const reply = await new HttpKernel(new App(new FakeResolver()), {
        middleware: [middleware],
        onError: () => {},
      }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
        kind,
        resource: 'invoices',
        name: 'missing',
        args: [],
      })

      assert.deepEqual(reply, {
        status: 404,
        contentType: 'application/vnd.backlit+json',
        body: JSON.stringify(error(404, `Unknown ${kind} "invoices.missing"`)),
      })
      assert.isFalse(ran)
    })

  test(
    'give an error response with status 404 for a {kind} with {count} args, and run no middleware'
  )
    .with([
      { kind: 'view' as const, count: 'no', args: [] },
      { kind: 'zone' as const, count: 'two', args: ['7', '8'] },
      { kind: 'action' as const, count: 'two', args: ['7', '8'] },
    ])
    .run(async ({ assert }, { kind, args }) => {
      const stack: string[] = []
      const handler = {
        isPublic: true,
        params: ['id'],
        call: async () => {
          stack.push('handler')
          return success()
        },
      }
      const resolver = new FakeResolver()
        .addView({ resource: 'invoices', view: 'show' }, handler)
        .addZone({ resource: 'invoices', zone: 'show' }, handler)
        .addAction({ resource: 'invoices', action: 'show' }, handler)
      const middleware: Middleware = async (_ctx, next) => {
        stack.push('middleware')
        return next()
      }

      const reply = await new HttpKernel(new App(resolver), {
        middleware: [middleware],
        onError: () => {},
      }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
        kind,
        resource: 'invoices',
        name: 'show',
        args,
      })

      assert.deepEqual(reply, {
        status: 404,
        contentType: 'application/vnd.backlit+json',
        body: JSON.stringify(error(404, `Unknown ${kind} "invoices.show"`)),
      })
      assert.deepEqual(stack, [])
    })

  test('give the 404 before it reads the body of an unknown action', async ({ assert }) => {
    const bodyparser = new FakeBodyparserAdapter('{', 'application/json')
    const http = new HttpDataFactory().merge({ method: 'POST', bodyparser }).create()

    const reply = await new HttpKernel(new App(new FakeResolver()), { onError: () => {} }).handle(
      http,
      { kind: 'action', resource: 'invoices', name: 'missing', args: [] }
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
      new HttpDataFactory().create(),
      { kind: 'view', resource: 'invoices', name: 'index', args: [] }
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
      new HttpDataFactory().merge({ method: 'POST' }).create(),
      { kind: 'action', resource: 'invoices', name: 'import', args: [] }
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
      const http = new HttpDataFactory().merge({ method: 'POST' }).create()

      const reply = await new HttpKernel(new App(resolver), {
        middleware: [middleware],
        onError: (failed, ctx) => {
          reported.push({ error: failed, ctx })
        },
      }).handle(
        http,
        failIn === 'action'
          ? { kind: 'action', resource: 'invoices', name: 'delete', args: [] }
          : { kind: 'view', resource: 'invoices', name: 'index', args: [] }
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

  test('end a stream that throws with an error event', async ({ assert }) => {
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'import' },
      {
        isPublic: true,
        call: async function* () {
          yield success()
          throw new TypeError('Lost the connection to the database')
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
      new HttpDataFactory().merge({ method: 'POST' }).create(),
      { kind: 'action', resource: 'invoices', name: 'import', args: [] }
    )

    assert.equal(reply.status, 200)
    assert.deepEqual(await readEvents(reply.body), [
      sseEvent(success()),
      sseEvent(error(500, 'Server error')),
    ])
  })

  test('give the error of a stream to onError, with the context of the call', async ({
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
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'import',
      args: [],
    })
    await readEvents(reply.body)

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
      }).handle(
        new HttpDataFactory()
          .merge({ method: 'POST', bodyparser: new FakeBodyparserAdapter(body, contentType) })
          .create(),
        {
          kind: 'action',
          resource: 'invoices',
          name: 'update',
          args: [],
        }
      )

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
      { target: 'a zone', kind: 'zone' as const },
      { target: 'an action', kind: 'action' as const },
    ])
    .run(async ({ assert }, { kind }) => {
      const resolver = new FailingResolver(new Error('The resource failed to load'))

      const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
        new HttpDataFactory().merge({ method: 'POST' }).create(),
        { kind, resource: 'invoices', name: 'index', args: [] }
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
      { target: 'a zone', kind: 'zone' as const },
      { target: 'an action', kind: 'action' as const },
    ])
    .run(async ({ assert }, { kind }) => {
      const failure = new Error('The resource failed to load')
      const reported: { error: unknown; ctx: Context }[] = []
      const http = new HttpDataFactory().merge({ method: 'POST' }).create()

      await new HttpKernel(new App(new FailingResolver(failure)), {
        onError: (failed, ctx) => {
          reported.push({ error: failed, ctx })
        },
      }).handle(http, { kind, resource: 'invoices', name: 'index', args: [] })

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
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        bodyparser: new FailingBodyparserAdapter(new Error('socket reset')),
      })
      .create()

    const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      args: [],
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
    const http = new HttpDataFactory()
      .merge({ method: 'POST', bodyparser: new FailingBodyparserAdapter(failure) })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (failed, ctx) => {
        reported.push({ error: failed, ctx })
      },
    }).handle(http, { kind: 'action', resource: 'invoices', name: 'update', args: [] })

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
    const cookies = new FakeCookiesAdapter()
    const http = new HttpDataFactory().merge({ cookies }).create()

    await new HttpKernel(new App(resolver), { middleware: [remember], onError: () => {} }).handle(
      http,
      { kind: 'view', resource: 'invoices', name: 'index', args: [] }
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

test.group('HttpKernel | tracing', (group) => {
  // beacon-allow server/tracing.md: Bun before oven-sh/bun#49415 has no hasSubscribers; tracing is not supported there
  group.tap((t) =>
    t.skip(
      tracingChannels.httpHandle.hasSubscribers === undefined,
      'This runtime has no hasSubscribers on a tracing channel (Bun before oven-sh/bun#49415)'
    )
  )

  test('publish the kind, the resource and the name of the call at the start', async ({
    assert,
  }) => {
    const events = recordTraces()
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => success() }
    )

    await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
      new HttpDataFactory().merge({ cookies: new FakeCookiesAdapter({ session: 'abc' }) }).create(),
      { kind: 'view', resource: 'invoices', name: 'index', args: [] }
    )

    assert.deepEqual(events[0], {
      event: 'start',
      data: { kind: 'view', resource: 'invoices', name: 'index' },
    })
  })

  test('end the span of one response when handle gives its reply, with the status of the reply', async ({
    assert,
  }) => {
    const events = recordTraces()
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'update' },
      { isPublic: true, call: async () => error(422, 'The amount is too high') }
    )

    await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
      new HttpDataFactory()
        .merge({
          method: 'POST',
          bodyparser: new FakeBodyparserAdapter('{"amount":10}', 'application/json'),
        })
        .create(),
      { kind: 'action', resource: 'invoices', name: 'update', args: [] }
    )

    assert.deepEqual(eventNames(events), ['start', 'end', 'asyncStart', 'asyncEnd'])
    assert.deepEqual(events[3]?.data, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      status: 422,
    })
  })

  test('publish an error event for an error of {source} that goes to onError')
    .with([
      { source: 'the resolver', failIn: 'resolver' as const },
      { source: 'the body', failIn: 'body' as const },
      { source: 'a middleware', failIn: 'middleware' as const },
      { source: 'a view', failIn: 'view' as const },
      { source: 'an action', failIn: 'action' as const },
    ])
    .run(async ({ assert }, { failIn }) => {
      const events = recordTraces()
      const failure = new RangeError('Lost the connection to the database')
      const reported: unknown[] = []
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
      const resolver =
        failIn === 'resolver'
          ? new FailingResolver(failure)
          : new FakeResolver()
              .addView({ resource: 'invoices', view: 'index' }, handler)
              .addAction(
                { resource: 'invoices', action: 'update' },
                failIn === 'body' ? { isPublic: true, call: async () => refresh() } : handler
              )
      const http =
        failIn === 'body'
          ? new HttpDataFactory()
              .merge({ method: 'POST', bodyparser: new FailingBodyparserAdapter(failure) })
              .create()
          : new HttpDataFactory().merge({ method: 'POST' }).create()
      const isAction = failIn === 'body' || failIn === 'action'

      await new HttpKernel(new App(resolver), {
        middleware: [middleware],
        onError: (failed) => {
          reported.push(failed)
        },
      }).handle(
        http,
        isAction
          ? { kind: 'action', resource: 'invoices', name: 'update', args: [] }
          : { kind: 'view', resource: 'invoices', name: 'index', args: [] }
      )

      assert.deepEqual(eventNames(events), ['start', 'end', 'error', 'asyncStart', 'asyncEnd'])
      assert.strictEqual(events[2]?.data.error, failure)
      assert.equal(events[4]?.data.status, 500)
      assert.deepEqual(reported, [failure])
    })

  test('publish an error event for an error of a stream while it is read', async ({ assert }) => {
    const events = recordTraces()
    const failure = new RangeError('Lost the connection to the database')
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

    const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
      new HttpDataFactory().merge({ method: 'POST' }).create(),
      { kind: 'action', resource: 'invoices', name: 'import', args: [] }
    )
    await readEvents(reply.body)

    assert.deepEqual(eventNames(events), ['start', 'end', 'error', 'asyncStart', 'asyncEnd'])
    assert.strictEqual(events[2]?.data.error, failure)
    assert.equal(events[4]?.data.status, 200)
  })

  test('publish no error event for a {status}, only its status')
    .with([
      { status: 404, kind: 'view' as const, name: 'missing', body: '' },
      { status: 400, kind: 'action' as const, name: 'update', body: '{' },
      { status: 401, kind: 'view' as const, name: 'index', body: '' },
    ])
    .run(async ({ assert }, { status, kind, name, body }) => {
      const events = recordTraces()
      const resolver = new FakeResolver()
        .addView(
          { resource: 'invoices', view: 'index' },
          { isPublic: false, call: async () => success() }
        )
        .addAction(
          { resource: 'invoices', action: 'update' },
          { isPublic: true, call: async () => refresh() }
        )

      const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
        new HttpDataFactory()
          .merge({
            method: 'POST',
            bodyparser: new FakeBodyparserAdapter(body, 'application/json'),
          })
          .create(),
        { kind, resource: 'invoices', name, args: [] }
      )

      assert.equal(reply.status, status)
      assert.deepEqual(eventNames(events), ['start', 'end', 'asyncStart', 'asyncEnd'])
      assert.equal(events[3]?.data.status, status)
    })

  test('end the span of a stream only after its last event is read', async ({ assert }) => {
    const events = recordTraces()
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'import' },
      { isPublic: true, call: () => streamOf(success(), refresh()) }
    )

    const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
      new HttpDataFactory().merge({ method: 'POST' }).create(),
      { kind: 'action', resource: 'invoices', name: 'import', args: [] }
    )
    const namesAtReply = eventNames(events)
    await readEvents(reply.body)

    assert.deepEqual(namesAtReply, ['start', 'end'])
    assert.deepEqual(eventNames(events), ['start', 'end', 'asyncStart', 'asyncEnd'])
    assert.equal(events[3]?.data.status, 200)
  })

  test('end the span of a stream when the adapter cancels it', async ({ assert }) => {
    const events = recordTraces()
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'import' },
      { isPublic: true, call: () => streamOf(success(), refresh()) }
    )

    const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
      new HttpDataFactory().merge({ method: 'POST' }).create(),
      { kind: 'action', resource: 'invoices', name: 'import', args: [] }
    )
    if (typeof reply.body === 'string') {
      throw new TypeError('The reply is one response, not a stream')
    }
    const iterator = reply.body[Symbol.asyncIterator]()
    await iterator.next()
    const namesAfterFirstEvent = eventNames(events)
    await iterator.return?.()

    assert.deepEqual(namesAfterFirstEvent, ['start', 'end'])
    assert.deepEqual(eventNames(events), ['start', 'end', 'asyncStart', 'asyncEnd'])
    assert.equal(events[3]?.data.status, 200)
  })

  test('end the span with the error of onError, and reject with it', async ({ assert }) => {
    const events = recordTraces()
    const failure = new RangeError('Lost the connection to the database')
    const reporterFailure = new RangeError('The error tracker is down')
    const resolver = new FailingResolver(failure)

    await assert.rejects(
      () =>
        new HttpKernel(new App(resolver), {
          onError: () => {
            throw reporterFailure
          },
        }).handle(new HttpDataFactory().create(), {
          kind: 'view',
          resource: 'invoices',
          name: 'index',
          args: [],
        }),
      'The error tracker is down'
    )

    assert.deepEqual(eventNames(events), [
      'start',
      'end',
      'error',
      'error',
      'asyncStart',
      'asyncEnd',
    ])
    assert.strictEqual(events[3]?.data.error, reporterFailure)
  })

  test('publish the kind zone and no args for a call of a zone', async ({ assert }) => {
    const events = recordTraces()
    const resolver = new FakeResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      { isPublic: true, params: ['id'], call: async () => success() }
    )

    await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
      new HttpDataFactory().create(),
      {
        kind: 'zone',
        resource: 'invoices',
        name: 'payments',
        args: ['7'],
      }
    )

    assert.deepEqual(events[0], {
      event: 'start',
      data: { kind: 'zone', resource: 'invoices', name: 'payments' },
    })
    assert.deepEqual(events.at(-1), {
      event: 'asyncEnd',
      data: { kind: 'zone', resource: 'invoices', name: 'payments', status: 200 },
    })
  })

  test('publish nothing for the manifest', ({ assert }) => {
    const events = recordTraces()

    new HttpKernel(new App(new FakeResolver(), { manifest: makeManifest() }), {
      onError: () => {},
    }).manifest()

    assert.deepEqual(events, [])
  })

  test('publish nothing for a call that starts with no subscriber', async ({ assert }) => {
    let events: ReturnType<typeof recordTraces> = []
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: true,
        call: async () => {
          events = recordTraces()
          return success()
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), { onError: () => {} }).handle(
      new HttpDataFactory().create(),
      { kind: 'view', resource: 'invoices', name: 'index', args: [] }
    )

    assert.equal(reply.status, 200)
    assert.deepEqual(events, [])
  })
})
