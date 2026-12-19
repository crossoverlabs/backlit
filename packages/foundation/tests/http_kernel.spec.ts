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

import { appManifest } from './fixtures/manifest.ts'
import { refreshResponse, successResponse } from './fixtures/responses.ts'
import { collectStream } from './helpers/collect_stream.ts'
import { recordTraces } from './helpers/tracing.ts'
import {
  HttpDataFactory,
  InMemoryBodyParser,
  InMemoryCookies,
  InMemoryResolver,
} from '../src/factories/main.ts'
import { App, Context, HttpKernel, tracingChannels } from '../src/main.ts'
import type { HttpAddress, Middleware } from '../src/types.ts'
import packageJson from '../package.json' with { type: 'json' }

test.group('HttpKernel | entry points', () => {
  test('call the view with the protocol, the address and ctx.http', async ({ assert }) => {
    const viewContexts: Context[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: true,
        params: [],
        call: async (ctx) => {
          viewContexts.push(ctx)
          return { ...successResponse }
        },
      }
    )
    const http = new HttpDataFactory().create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.lengthOf(viewContexts, 1)
    assert.instanceOf(viewContexts[0], Context)
    assert.equal(viewContexts[0]?.protocol, 'backlit')
    assert.equal(viewContexts[0]?.kind, 'view')
    assert.equal(viewContexts[0]?.resource, 'invoices')
    assert.equal(viewContexts[0]?.name, 'index')
    assert.isTrue(viewContexts[0]?.isPublic)
    assert.strictEqual(viewContexts[0]?.http, http)
  })

  test('call the action with ctx.http and the JSON body as its input', async ({ assert }) => {
    const calls: { ctx: Context; input: unknown }[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'update' },
      {
        isPublic: true,
        params: [],
        call: async (ctx, input) => {
          calls.push({ ctx, input })
          return { ...refreshResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        bodyparser: new InMemoryBodyParser('{"amount":10}', 'application/json; charset=utf-8'),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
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

  test('pass the parsed {contentType} body to the action')
    .with([
      { contentType: 'application/x-www-form-urlencoded', body: 'amount=10' },
      {
        contentType: 'multipart/form-data; boundary=b',
        body: '--b\r\nContent-Disposition: form-data; name="amount"\r\n\r\n10\r\n--b--\r\n',
      },
    ])
    .run(async ({ assert }, { contentType, body }) => {
      const inputs: unknown[] = []
      const resolver = new InMemoryResolver().addAction(
        { resource: 'invoices', action: 'update' },
        {
          isPublic: true,
          params: [],
          call: async (_ctx, input) => {
            inputs.push(input)
            return { ...refreshResponse }
          },
        }
      )
      const http = new HttpDataFactory()
        .merge({ method: 'POST', bodyparser: new InMemoryBodyParser(body, contentType) })
        .create()

      await new HttpKernel(new App(resolver), {
        onError: (reportedError) => {
          throw reportedError
        },
      }).handle(http, {
        kind: 'action',
        resource: 'invoices',
        name: 'update',
        args: [],
      })

      assert.deepEqual(inputs, [{ amount: '10' }])
    })

  test('pass the body parser result to the action for other content types', async ({ assert }) => {
    const inputs: unknown[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'update' },
      {
        isPublic: true,
        params: [],
        call: async (_ctx, input) => {
          inputs.push(input)
          return { ...refreshResponse }
        },
      }
    )
    const bodyparser = new InMemoryBodyParser('amount', 'text/plain')
    const http = new HttpDataFactory().merge({ method: 'POST', bodyparser }).create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      args: [],
    })

    assert.deepEqual(inputs, ['amount'])
    assert.equal(bodyparser.parseAttemptCount, 1)
  })

  test('reuse the parsed action input when the handler calls ctx.http.body()', async ({
    assert,
  }) => {
    const handlerReads: { input: unknown; body: unknown }[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'update' },
      {
        isPublic: true,
        params: [],
        call: async (ctx, input) => {
          handlerReads.push({ input, body: await ctx.http?.body() })
          return { ...refreshResponse }
        },
      }
    )
    const bodyparser = new InMemoryBodyParser('{"amount":10}', 'application/json')
    const http = new HttpDataFactory().merge({ method: 'POST', bodyparser }).create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      args: [],
    })

    assert.lengthOf(handlerReads, 1)
    assert.strictEqual(handlerReads[0]?.body, handlerReads[0]?.input)
    assert.equal(bodyparser.parseAttemptCount, 1)
  })

  test('read no body for a view', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, params: [], call: async () => ({ ...successResponse }) }
    )
    const bodyparser = new InMemoryBodyParser('{', 'application/json')
    const http = new HttpDataFactory().merge({ bodyparser }).create()

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.equal(reply.status, 200)
    assert.equal(bodyparser.parseAttemptCount, 0)
  })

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
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: true,
        params: [],
        call: async () => {
          steps.push('view')
          return { ...successResponse }
        },
      }
    )

    await new HttpKernel(new App(resolver), {
      middleware: [first, second],
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.deepEqual(steps, ['first', 'second', 'view'])
  })

  test('authorize a private view with the user set by middleware', async ({ assert }) => {
    const auth: Middleware = async (ctx, next) => {
      if (ctx.http?.cookies.get('session') === 'abc') {
        ctx.user = { id: 1 }
      }
      return next()
    }
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: false, params: [], call: async () => ({ ...successResponse }) }
    )
    const kernel = new HttpKernel(new App(resolver), {
      middleware: [auth],
      onError: (reportedError) => {
        throw reportedError
      },
    })

    const reply = await kernel.handle(
      new HttpDataFactory().merge({ cookies: new InMemoryCookies({ session: 'abc' }) }).create(),
      { kind: 'view', resource: 'invoices', name: 'index', args: [] }
    )

    assert.equal(reply.status, 200)
  })

  test('reject a private view when middleware leaves the user unset', async ({ assert }) => {
    const auth: Middleware = async (ctx, next) => {
      if (ctx.http?.cookies.get('session') === 'abc') {
        ctx.user = { id: 1 }
      }
      return next()
    }
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: false, params: [], call: async () => ({ ...successResponse }) }
    )
    const kernel = new HttpKernel(new App(resolver), {
      middleware: [auth],
      onError: (reportedError) => {
        throw reportedError
      },
    })

    const reply = await kernel.handle(new HttpDataFactory().create(), {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.equal(reply.status, 401)
  })
})

test.group('HttpKernel | zones and args', () => {
  test('pass the kind, args and params to the zone', async ({ assert }) => {
    const zoneContexts: Context[] = []
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      {
        isPublic: true,
        params: ['id'],
        call: async (ctx) => {
          zoneContexts.push(ctx)
          return { ...successResponse }
        },
      }
    )
    const http = new HttpDataFactory().create()

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      args: ['7'],
    })

    assert.equal(reply.status, 200)
    assert.lengthOf(zoneContexts, 1)
    assert.equal(zoneContexts[0]?.kind, 'zone')
    assert.equal(zoneContexts[0]?.name, 'payments')
    assert.deepEqual(zoneContexts[0]?.args, ['7'])
    assert.deepEqual(zoneContexts[0]?.params, { id: '7' })
    assert.strictEqual(zoneContexts[0]?.http, http)
  })

  test('read no body for a zone', async ({ assert }) => {
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      { isPublic: true, params: ['id'], call: async () => ({ ...successResponse }) }
    )
    const bodyparser = new InMemoryBodyParser('{', 'application/json')
    const http = new HttpDataFactory().merge({ bodyparser }).create()

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      args: ['7'],
    })

    assert.equal(reply.status, 200)
    assert.equal(bodyparser.parseAttemptCount, 0)
  })

  test('call the action with its params and the body as its input', async ({ assert }) => {
    const calls: { params: Record<string, string>; input: unknown }[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'approve' },
      {
        isPublic: true,
        params: ['id'],
        call: async (ctx, input) => {
          calls.push({ params: ctx.params, input })
          return { ...refreshResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        bodyparser: new InMemoryBodyParser('{"note":"Paid"}', 'application/json'),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: ['7'],
    })

    assert.deepEqual(calls, [{ params: { id: '7' }, input: { note: 'Paid' } }])
  })

  test('pass route arguments to middleware', async ({ assert }) => {
    const middlewareArgs: string[][] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'show' },
      { isPublic: true, params: ['id'], call: async () => ({ ...successResponse }) }
    )
    const middleware: Middleware = async (ctx, next) => {
      middlewareArgs.push(ctx.args)
      return next()
    }

    await new HttpKernel(new App(resolver), {
      middleware: [middleware],
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      args: ['7'],
    })

    assert.deepEqual(middlewareArgs, [['7']])
  })
})

test.group('HttpKernel | manifest', () => {
  test('return the manifest with status 200 and the Backlit media type', ({ assert }) => {
    const kernel = new HttpKernel(new App(new InMemoryResolver(), { manifest: appManifest }), {
      onError: (reportedError) => {
        throw reportedError
      },
    })

    assert.deepEqual(kernel.manifest(), {
      status: 200,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify(appManifest),
    })
  })

  test('return 404 when the app has no manifest', ({ assert }) => {
    const kernel = new HttpKernel(new App(new InMemoryResolver()), {
      onError: (reportedError) => {
        throw reportedError
      },
    })

    assert.deepEqual(kernel.manifest(), {
      status: 404,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify({
        backlit: packageJson.version,
        type: 'error',
        status: 404,
        message: 'No manifest',
      }),
    })
  })

  test('serve the manifest without running middleware or resolving an address', ({ assert }) => {
    const stack: string[] = []
    const refuse: Middleware = async () => {
      stack.push('middleware')
      return { backlit: packageJson.version, type: 'error', status: 401, message: 'Sign in' }
    }
    const resolver = new InMemoryResolver()
    const app = new App(resolver, { manifest: appManifest })

    const reply = new HttpKernel(app, {
      middleware: [refuse],
      onError: (reportedError) => {
        throw reportedError
      },
    }).manifest()

    assert.equal(reply.status, 200)
    assert.deepEqual(stack, [])
    assert.equal(resolver.lookupCount, 0)
  })
})

test.group('HttpKernel | unknown address', () => {
  test('return 404 for an unknown {kind} before running middleware')
    .with([{ kind: 'view' as const }, { kind: 'zone' as const }, { kind: 'action' as const }])
    .run(async ({ assert }, { kind }) => {
      let hasMiddlewareRun = false
      const middleware: Middleware = async (_ctx, next) => {
        hasMiddlewareRun = true
        return next()
      }

      const reply = await new HttpKernel(new App(new InMemoryResolver()), {
        middleware: [middleware],
        onError: (reportedError) => {
          throw reportedError
        },
      }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
        kind,
        resource: 'invoices',
        name: 'missing',
        args: [],
      })

      assert.deepEqual(reply, {
        status: 404,
        contentType: 'application/vnd.backlit+json',
        body: JSON.stringify({
          backlit: packageJson.version,
          type: 'error',
          status: 404,
          message: `Unknown ${kind} "invoices.missing"`,
        }),
      })
      assert.isFalse(hasMiddlewareRun)
    })

  test('return 404 before running middleware for a {kind} with {count} args')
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
          return { ...successResponse }
        },
      }
      const resolver = new InMemoryResolver()
        .addView({ resource: 'invoices', view: 'show' }, handler)
        .addZone({ resource: 'invoices', zone: 'show' }, handler)
        .addAction({ resource: 'invoices', action: 'show' }, handler)
      const middleware: Middleware = async (_ctx, next) => {
        stack.push('middleware')
        return next()
      }

      const reply = await new HttpKernel(new App(resolver), {
        middleware: [middleware],
        onError: (reportedError) => {
          throw reportedError
        },
      }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
        kind,
        resource: 'invoices',
        name: 'show',
        args,
      })

      assert.deepEqual(reply, {
        status: 404,
        contentType: 'application/vnd.backlit+json',
        body: JSON.stringify({
          backlit: packageJson.version,
          type: 'error',
          status: 404,
          message: `Unknown ${kind} "invoices.show"`,
        }),
      })
      assert.deepEqual(stack, [])
    })

  test('return 404 for an unknown action without reading the body', async ({ assert }) => {
    const bodyparser = new InMemoryBodyParser('{', 'application/json')
    const http = new HttpDataFactory().merge({ method: 'POST', bodyparser }).create()

    const reply = await new HttpKernel(new App(new InMemoryResolver()), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, { kind: 'action', resource: 'invoices', name: 'missing', args: [] })

    assert.equal(reply.status, 404)
    assert.equal(bodyparser.parseAttemptCount, 0)
  })
})

test.group('HttpKernel | replies', () => {
  test('return the response status, Backlit media type and JSON body', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: true,
        params: [],
        call: async () => ({
          backlit: packageJson.version,
          type: 'error',
          status: 422,
          message: 'The amount is too high',
        }),
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.deepEqual(reply, {
      status: 422,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify({
        backlit: packageJson.version,
        type: 'error',
        status: 422,
        message: 'The amount is too high',
      }),
    })
  })

  test('stream one SSE event per response with status 200', async ({ assert }) => {
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'import' },
      {
        isPublic: true,
        params: [],
        async *call() {
          yield { ...successResponse }
          yield { ...refreshResponse }
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'import',
      args: [],
    })

    assert.equal(reply.status, 200)
    assert.equal(reply.contentType, 'text/event-stream')
    if (typeof reply.body === 'string') {
      return assert.fail('Expected an event stream')
    }
    assert.deepEqual(await collectStream(reply.body), [
      `data: {"backlit":"${packageJson.version}","type":"success","status":200}\n\n`,
      `data: {"backlit":"${packageJson.version}","type":"refresh","status":200}\n\n`,
    ])
  })
})

test.group('HttpKernel | errors', () => {
  test('report errors from {source} to onError and return 500')
    .with([
      {
        source: 'a middleware function',
        setup: (failure: Error) => ({
          middleware: [
            async () => {
              throw failure
            },
          ] as Middleware[],
          resolver: new InMemoryResolver().addView(
            { resource: 'invoices', view: 'index' },
            { isPublic: true, params: [], call: async () => ({ ...successResponse }) }
          ),
          address: { kind: 'view', resource: 'invoices', name: 'index', args: [] } as HttpAddress,
        }),
      },
      {
        source: 'a view',
        setup: (failure: Error) => ({
          middleware: [] as Middleware[],
          resolver: new InMemoryResolver().addView(
            { resource: 'invoices', view: 'index' },
            {
              isPublic: true,
              params: [],
              call: async () => {
                throw failure
              },
            }
          ),
          address: { kind: 'view', resource: 'invoices', name: 'index', args: [] } as HttpAddress,
        }),
      },
      {
        source: 'an action',
        setup: (failure: Error) => ({
          middleware: [] as Middleware[],
          resolver: new InMemoryResolver().addAction(
            { resource: 'invoices', action: 'delete' },
            {
              isPublic: true,
              params: [],
              call: async () => {
                throw failure
              },
            }
          ),
          address: {
            kind: 'action',
            resource: 'invoices',
            name: 'delete',
            args: [],
          } as HttpAddress,
        }),
      },
    ])
    .run(async ({ assert }, { setup }) => {
      const failure = new TypeError('Lost the connection to the database')
      const reported: { error: unknown; ctx: Context }[] = []
      const { middleware, resolver, address } = setup(failure)
      const http = new HttpDataFactory().merge({ method: 'POST' }).create()

      const reply = await new HttpKernel(new App(resolver), {
        middleware,
        onError: (reportedError, ctx) => {
          reported.push({ error: reportedError, ctx })
        },
      }).handle(http, address)

      assert.deepEqual(reply, {
        status: 500,
        contentType: 'application/vnd.backlit+json',
        body: JSON.stringify({
          backlit: packageJson.version,
          type: 'error',
          status: 500,
          message: 'Server error',
        }),
      })
      assert.lengthOf(reported, 1)
      assert.strictEqual(reported[0]?.error, failure)
      assert.strictEqual(reported[0]?.ctx.http, http)
      assert.equal(reported[0]?.ctx.resource, 'invoices')
    })

  test('send a final error event when the stream throws', async ({ assert }) => {
    const failure = new TypeError('Lost the connection to the database')
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'import' },
      {
        isPublic: true,
        params: [],
        call: async function* () {
          yield { ...successResponse }
          throw failure
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        /** Let the stream send its final error event. */
        if (reportedError !== failure) {
          throw reportedError
        }
      },
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'import',
      args: [],
    })

    assert.equal(reply.status, 200)
    if (typeof reply.body === 'string') {
      return assert.fail('Expected an event stream')
    }
    assert.deepEqual(await collectStream(reply.body), [
      `data: {"backlit":"${packageJson.version}","type":"success","status":200}\n\n`,
      `data: {"backlit":"${packageJson.version}","type":"error","status":500,"message":"Server error"}\n\n`,
    ])
  })

  test('pass stream errors and the request context to onError', async ({ assert }) => {
    const failure = new TypeError('Lost the connection to the database')
    const reported: { error: unknown; ctx: Context }[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'import' },
      {
        isPublic: true,
        params: [],
        call: async function* () {
          yield { ...successResponse }
          throw failure
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError, ctx) => {
        reported.push({ error: reportedError, ctx })
      },
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'import',
      args: [],
    })
    if (typeof reply.body === 'string') {
      return assert.fail('Expected an event stream')
    }
    await collectStream(reply.body)

    assert.lengthOf(reported, 1)
    assert.strictEqual(reported[0]?.error, failure)
    assert.equal(reported[0]?.ctx.name, 'import')
  })

  test('return 400 for {title} before running middleware')
    .with([
      { title: 'a JSON body that is not valid', contentType: 'application/json', body: '{' },
      {
        title: 'a form data body that is not valid',
        contentType: 'multipart/form-data; boundary=b',
        body: 'not multipart',
      },
    ])
    .run(async ({ assert }, { contentType, body }) => {
      let hasMiddlewareRun = false
      const reported: unknown[] = []
      const middleware: Middleware = async (_ctx, next) => {
        hasMiddlewareRun = true
        return next()
      }
      const resolver = new InMemoryResolver().addAction(
        { resource: 'invoices', action: 'update' },
        { isPublic: true, params: [], call: async () => ({ ...refreshResponse }) }
      )

      const reply = await new HttpKernel(new App(resolver), {
        middleware: [middleware],
        onError: (reportedError) => {
          reported.push(reportedError)
        },
      }).handle(
        new HttpDataFactory()
          .merge({ method: 'POST', bodyparser: new InMemoryBodyParser(body, contentType) })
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
        body: JSON.stringify({
          backlit: packageJson.version,
          type: 'error',
          status: 400,
          message: 'Bad request',
        }),
      })
      assert.isFalse(hasMiddlewareRun)
      assert.deepEqual(reported, [])
    })
  test('return 500 when the resolver throws for {target}')
    .with([
      { target: 'a view', kind: 'view' as const },
      { target: 'a zone', kind: 'zone' as const },
      { target: 'an action', kind: 'action' as const },
    ])
    .run(async ({ assert }, { kind }) => {
      const failure = new Error('The resource failed to load')
      const resolver = new InMemoryResolver()
      resolver[kind] = () => Promise.reject(failure)

      const reply = await new HttpKernel(new App(resolver), {
        onError: (reportedError) => {
          /** Let the kernel return 500 for the resolver failure. */
          if (reportedError !== failure) {
            throw reportedError
          }
        },
      }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
        kind,
        resource: 'invoices',
        name: 'index',
        args: [],
      })

      assert.deepEqual(reply, {
        status: 500,
        contentType: 'application/vnd.backlit+json',
        body: JSON.stringify({
          backlit: packageJson.version,
          type: 'error',
          status: 500,
          message: 'Server error',
        }),
      })
    })

  test('report resolver errors for {target} to onError with a private route context')
    .with([
      { target: 'a view', kind: 'view' as const },
      { target: 'a zone', kind: 'zone' as const },
      { target: 'an action', kind: 'action' as const },
    ])
    .run(async ({ assert }, { kind }) => {
      const failure = new Error('The resource failed to load')
      const reported: { error: unknown; ctx: Context }[] = []
      const http = new HttpDataFactory().merge({ method: 'POST' }).create()

      const resolver = new InMemoryResolver()
      resolver[kind] = () => Promise.reject(failure)

      await new HttpKernel(new App(resolver), {
        onError: (reportedError, ctx) => {
          reported.push({ error: reportedError, ctx })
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

  test('return 500 for an unexpected body parser error', async ({ assert }) => {
    const failure = new Error('socket reset')
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'update' },
      { isPublic: true, params: [], call: async () => ({ ...refreshResponse }) }
    )
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        bodyparser: { body: () => Promise.reject(failure) },
      })
      .create()

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        /** Let the kernel return 500 for the body parser failure. */
        if (reportedError !== failure) {
          throw reportedError
        }
      },
    }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      args: [],
    })

    assert.deepEqual(reply, {
      status: 500,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify({
        backlit: packageJson.version,
        type: 'error',
        status: 500,
        message: 'Server error',
      }),
    })
  })

  test('pass unexpected body parser errors and the request context to onError', async ({
    assert,
  }) => {
    const failure = new RangeError('The body is larger than the limit of the framework')
    const reported: { error: unknown; ctx: Context }[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'update' },
      { isPublic: true, params: [], call: async () => ({ ...refreshResponse }) }
    )
    const http = new HttpDataFactory()
      .merge({ method: 'POST', bodyparser: { body: () => Promise.reject(failure) } })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError, ctx) => {
        reported.push({ error: reportedError, ctx })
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
  test('preserve cookies set by middleware', async ({ assert }) => {
    const setThemeCookie: Middleware = async (ctx, next) => {
      ctx.http?.cookies.set('theme', 'dark')
      return next()
    }
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, params: [], call: async () => ({ ...successResponse }) }
    )
    const cookies = new InMemoryCookies()
    const http = new HttpDataFactory().merge({ cookies }).create()

    await new HttpKernel(new App(resolver), {
      middleware: [setThemeCookie],
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, { kind: 'view', resource: 'invoices', name: 'index', args: [] })

    assert.equal(cookies.get('theme'), 'dark')
  })
})

test.group('HttpKernel | options', () => {
  test('throw when onError is not a function', ({ assert }) => {
    assert.throws(
      () =>
        new HttpKernel(new App(new InMemoryResolver()), {
          /** @ts-expect-error -- JavaScript callers can pass a string instead of a function */
          onError: 'log',
        }),
      InvalidArgumentsException,
      'Invalid HttpKernel options. The "onError" option must be a function'
    )
  })

  test('throw when middleware is not an array', ({ assert }) => {
    assert.throws(
      () =>
        new HttpKernel(new App(new InMemoryResolver()), {
          onError: (reportedError: unknown) => {
            throw reportedError
          },
          /** @ts-expect-error -- pass a single function instead of an array */
          middleware: async () => ({ ...successResponse }),
        }),
      InvalidArgumentsException,
      'Invalid HttpKernel options. The "middleware" option must be an array of functions'
    )
  })

  test('throw when a middleware entry is not a function', ({ assert }) => {
    assert.throws(
      () =>
        new HttpKernel(new App(new InMemoryResolver()), {
          onError: (reportedError: unknown) => {
            throw reportedError
          },
          /** @ts-expect-error -- the second entry is a string instead of a function */
          middleware: [async () => ({ ...successResponse }), 'auth'],
        }),
      InvalidArgumentsException,
      'Invalid HttpKernel options. Each item of the "middleware" option must be a function'
    )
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

  test('publish the call kind, resource and name when the trace starts', async ({ assert }) => {
    const events = recordTraces()
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, params: [], call: async () => ({ ...successResponse }) }
    )

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(
      new HttpDataFactory().merge({ cookies: new InMemoryCookies({ session: 'abc' }) }).create(),
      { kind: 'view', resource: 'invoices', name: 'index', args: [] }
    )

    assert.deepEqual(events[0], {
      event: 'start',
      data: { kind: 'view', resource: 'invoices', name: 'index' },
    })
  })

  test('end the span with the HTTP status when handle returns a single response', async ({
    assert,
  }) => {
    const events = recordTraces()
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'update' },
      {
        isPublic: true,
        params: [],
        call: async () => ({
          backlit: packageJson.version,
          type: 'error',
          status: 422,
          message: 'The amount is too high',
        }),
      }
    )

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(
      new HttpDataFactory()
        .merge({
          method: 'POST',
          bodyparser: new InMemoryBodyParser('{"amount":10}', 'application/json'),
        })
        .create(),
      { kind: 'action', resource: 'invoices', name: 'update', args: [] }
    )

    assert.deepEqual(
      events.map(({ event }) => event),
      ['start', 'end', 'asyncStart', 'asyncEnd']
    )
    assert.deepEqual(events[3]?.data, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      status: 422,
    })
  })

  test('publish an error event when onError receives an error from {source}')
    .with([
      {
        source: 'the resolver',
        setup: (failure: Error) => {
          const resolver = new InMemoryResolver()
          resolver.view = () => Promise.reject(failure)
          return {
            middleware: [] as Middleware[],
            resolver,
            http: new HttpDataFactory().merge({ method: 'POST' }).create(),
            address: { kind: 'view', resource: 'invoices', name: 'index', args: [] } as HttpAddress,
          }
        },
      },
      {
        source: 'the body',
        setup: (failure: Error) => ({
          middleware: [] as Middleware[],
          resolver: new InMemoryResolver().addAction(
            { resource: 'invoices', action: 'update' },
            { isPublic: true, params: [], call: async () => ({ ...refreshResponse }) }
          ),
          http: new HttpDataFactory()
            .merge({ method: 'POST', bodyparser: { body: () => Promise.reject(failure) } })
            .create(),
          address: {
            kind: 'action',
            resource: 'invoices',
            name: 'update',
            args: [],
          } as HttpAddress,
        }),
      },
      {
        source: 'a middleware function',
        setup: (failure: Error) => ({
          middleware: [
            async () => {
              throw failure
            },
          ] as Middleware[],
          resolver: new InMemoryResolver().addView(
            { resource: 'invoices', view: 'index' },
            { isPublic: true, params: [], call: async () => ({ ...successResponse }) }
          ),
          http: new HttpDataFactory().merge({ method: 'POST' }).create(),
          address: { kind: 'view', resource: 'invoices', name: 'index', args: [] } as HttpAddress,
        }),
      },
      {
        source: 'a view',
        setup: (failure: Error) => ({
          middleware: [] as Middleware[],
          resolver: new InMemoryResolver().addView(
            { resource: 'invoices', view: 'index' },
            {
              isPublic: true,
              params: [],
              call: async () => {
                throw failure
              },
            }
          ),
          http: new HttpDataFactory().merge({ method: 'POST' }).create(),
          address: { kind: 'view', resource: 'invoices', name: 'index', args: [] } as HttpAddress,
        }),
      },
      {
        source: 'an action',
        setup: (failure: Error) => ({
          middleware: [] as Middleware[],
          resolver: new InMemoryResolver().addAction(
            { resource: 'invoices', action: 'update' },
            {
              isPublic: true,
              params: [],
              call: async () => {
                throw failure
              },
            }
          ),
          http: new HttpDataFactory().merge({ method: 'POST' }).create(),
          address: {
            kind: 'action',
            resource: 'invoices',
            name: 'update',
            args: [],
          } as HttpAddress,
        }),
      },
    ])
    .run(async ({ assert }, { setup }) => {
      const events = recordTraces()
      const failure = new RangeError('Lost the connection to the database')
      const reported: unknown[] = []
      const { middleware, resolver, http, address } = setup(failure)

      await new HttpKernel(new App(resolver), {
        middleware,
        onError: (reportedError) => {
          reported.push(reportedError)
        },
      }).handle(http, address)

      assert.deepEqual(
        events.map(({ event }) => event),
        ['start', 'end', 'error', 'asyncStart', 'asyncEnd']
      )
      assert.strictEqual(events[2]?.data.error, failure)
      assert.equal(events[4]?.data.status, 500)
      assert.deepEqual(reported, [failure])
    })

  test('publish an error event if reading the stream fails', async ({ assert }) => {
    const events = recordTraces()
    const failure = new RangeError('Lost the connection to the database')
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'import' },
      {
        isPublic: true,
        params: [],
        call: async function* () {
          yield { ...successResponse }
          throw failure
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        /** Let the trace finish after the stream fails. */
        if (reportedError !== failure) {
          throw reportedError
        }
      },
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'import',
      args: [],
    })
    if (typeof reply.body === 'string') {
      return assert.fail('Expected an event stream')
    }
    await collectStream(reply.body)

    assert.deepEqual(
      events.map(({ event }) => event),
      ['start', 'end', 'error', 'asyncStart', 'asyncEnd']
    )
    assert.strictEqual(events[2]?.data.error, failure)
    assert.equal(events[4]?.data.status, 200)
  })

  test('record status {status} without publishing an error event')
    .with([
      { status: 404, kind: 'view' as const, name: 'missing', body: '' },
      { status: 400, kind: 'action' as const, name: 'update', body: '{' },
      { status: 401, kind: 'view' as const, name: 'index', body: '' },
    ])
    .run(async ({ assert }, { status, kind, name, body }) => {
      const events = recordTraces()
      const resolver = new InMemoryResolver()
        .addView(
          { resource: 'invoices', view: 'index' },
          { isPublic: false, params: [], call: async () => ({ ...successResponse }) }
        )
        .addAction(
          { resource: 'invoices', action: 'update' },
          { isPublic: true, params: [], call: async () => ({ ...refreshResponse }) }
        )

      const reply = await new HttpKernel(new App(resolver), {
        onError: (reportedError) => {
          throw reportedError
        },
      }).handle(
        new HttpDataFactory()
          .merge({
            method: 'POST',
            bodyparser: new InMemoryBodyParser(body, 'application/json'),
          })
          .create(),
        { kind, resource: 'invoices', name, args: [] }
      )

      assert.equal(reply.status, status)
      assert.deepEqual(
        events.map(({ event }) => event),
        ['start', 'end', 'asyncStart', 'asyncEnd']
      )
      assert.equal(events[3]?.data.status, status)
    })

  test('keep the span open until the last stream event is read', async ({ assert }) => {
    const events = recordTraces()
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'import' },
      {
        isPublic: true,
        params: [],
        async *call() {
          yield { ...successResponse }
          yield { ...refreshResponse }
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'import',
      args: [],
    })
    const namesAtReply = events.map(({ event }) => event)
    if (typeof reply.body === 'string') {
      return assert.fail('Expected an event stream')
    }
    await collectStream(reply.body)

    assert.deepEqual(namesAtReply, ['start', 'end'])
    assert.deepEqual(
      events.map(({ event }) => event),
      ['start', 'end', 'asyncStart', 'asyncEnd']
    )
    assert.equal(events[3]?.data.status, 200)
  })

  test('end the span of a stream when the adapter cancels it', async ({ assert }) => {
    const events = recordTraces()
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'import' },
      {
        isPublic: true,
        params: [],
        async *call() {
          yield { ...successResponse }
          yield { ...refreshResponse }
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'import',
      args: [],
    })
    if (typeof reply.body === 'string') {
      return assert.fail('Expected an event stream')
    }
    const iterator = reply.body[Symbol.asyncIterator]()
    await iterator.next()
    const namesAfterFirstEvent = events.map(({ event }) => event)
    await iterator.return?.()

    assert.deepEqual(namesAfterFirstEvent, ['start', 'end'])
    assert.deepEqual(
      events.map(({ event }) => event),
      ['start', 'end', 'asyncStart', 'asyncEnd']
    )
    assert.equal(events[3]?.data.status, 200)
  })

  test('trace and propagate errors thrown by onError', async ({ assert }) => {
    const events = recordTraces()
    const failure = new RangeError('Lost the connection to the database')
    const reporterFailure = new RangeError('The error tracker is down')
    const resolver = new InMemoryResolver()
    resolver.view = () => Promise.reject(failure)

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

    assert.deepEqual(
      events.map(({ event }) => event),
      ['start', 'end', 'error', 'error', 'asyncStart', 'asyncEnd']
    )
    assert.strictEqual(events[3]?.data.error, reporterFailure)
  })

  test('publish the zone kind without exposing route arguments', async ({ assert }) => {
    const events = recordTraces()
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      { isPublic: true, params: ['id'], call: async () => ({ ...successResponse }) }
    )

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      args: ['7'],
    })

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

    new HttpKernel(new App(new InMemoryResolver(), { manifest: appManifest }), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).manifest()

    assert.deepEqual(events, [])
  })

  test('skip tracing if the call starts without a subscriber', async ({ assert }) => {
    let events: ReturnType<typeof recordTraces> = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: true,
        params: [],
        call: async () => {
          events = recordTraces()
          return { ...successResponse }
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.equal(reply.status, 200)
    assert.deepEqual(events, [])
  })

  test('throw InvalidArgumentsException when options is not an object', ({ assert }) => {
    const app = new App(new InMemoryResolver())

    assert.throws(
      // @ts-expect-error runtime guard for untyped callers
      () => new HttpKernel(app, null),
      'Invalid HttpKernel options. The options must be an object'
    )
    assert.throws(
      // @ts-expect-error runtime guard for untyped callers
      () => new HttpKernel(app),
      'Invalid HttpKernel options. The options must be an object'
    )
  })

  test('report non-serializable single responses to onError and return 500', async ({ assert }) => {
    const reported: unknown[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: true,
        params: [],
        call: async () => ({ ...successResponse, count: 1n }) as unknown as typeof successResponse,
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (error) => {
        reported.push(error)
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.equal(reply.status, 500)
    assert.lengthOf(reported, 1)
    assert.instanceOf(reported[0], TypeError)
  })

  test('close the stream span when cancelled before the first read', async ({ assert }) => {
    const events = recordTraces()
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'import' },
      {
        isPublic: true,
        params: [],
        async *call() {
          yield { ...successResponse }
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'import',
      args: [],
    })
    if (typeof reply.body === 'string') {
      return assert.fail('Expected an event stream')
    }
    const iterator = reply.body[Symbol.asyncIterator]()
    await iterator.return?.()

    assert.deepEqual(
      events.map(({ event }) => event),
      ['start', 'end', 'asyncStart', 'asyncEnd']
    )
    assert.equal(events[3]?.data.status, 200)
  })

  test('publish reporter error and close the span when onError throws during a stream', async ({
    assert,
  }) => {
    const events = recordTraces()
    const streamFailure = new RangeError('Stream broke')
    const reporterFailure = new RangeError('Error tracker down')
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'import' },
      {
        isPublic: true,
        params: [],
        async *call() {
          yield { ...successResponse }
          throw streamFailure
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: () => {
        throw reporterFailure
      },
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'import',
      args: [],
    })
    if (typeof reply.body === 'string') {
      return assert.fail('Expected an event stream')
    }
    const iterator = reply.body[Symbol.asyncIterator]()
    await iterator.next()
    await assert.rejects(() => iterator.next(), 'Error tracker down')

    assert.deepEqual(
      events.map(({ event }) => event),
      ['start', 'end', 'error', 'error', 'asyncStart', 'asyncEnd']
    )
    assert.strictEqual(events[2]?.data.error, streamFailure)
    assert.strictEqual(events[3]?.data.error, reporterFailure)
  })

  test('close the stream span even if middleware replaces ctx.http', async ({ assert }) => {
    const events = recordTraces()
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'import' },
      {
        isPublic: true,
        params: [],
        async *call() {
          yield { ...successResponse }
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      middleware: [
        (ctx, next) => {
          ctx.http = new HttpDataFactory().create()
          return next()
        },
      ],
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'import',
      args: [],
    })
    if (typeof reply.body === 'string') {
      return assert.fail('Expected an event stream')
    }
    for await (const _event of reply.body) {
      // consume stream
    }

    assert.deepEqual(
      events.map(({ event }) => event),
      ['start', 'end', 'asyncStart', 'asyncEnd']
    )
  })
})
