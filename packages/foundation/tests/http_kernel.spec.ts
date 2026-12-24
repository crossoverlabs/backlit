/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { RuntimeException } from '@poppinss/exception'
import { test } from '@japa/runner'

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
import {
  App,
  Context,
  EmbedId,
  HandlerExecutor,
  HttpException,
  HttpKernel,
  NotFoundException,
  responseBuilder,
  tracingChannels,
  ValidationException,
} from '../src/main.ts'
import type { HandlerAddress, Middleware } from '../src/types.ts'
import packageJson from '../package.json' with { type: 'json' }

test.group('HttpKernel | entry points', () => {
  test('call the view with the address and ctx.http', async ({ assert }) => {
    const viewContexts: Context[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async (ctx) => {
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
    assert.equal(viewContexts[0]?.kind, 'view')
    assert.equal(viewContexts[0]?.resource, 'invoices')
    assert.equal(viewContexts[0]?.name, 'index')
    assert.isTrue(viewContexts[0]?.isPublic)
    assert.strictEqual(viewContexts[0]?.http, http)
  })

  test('call the action with ctx.http and the JSON body as its input', async ({ assert }) => {
    const calls: { ctx: Context; input: unknown }[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'update' },
      {
        isPublic: true,
        execute: async (ctx, input) => {
          calls.push({ ctx, input })
          return { ...refreshResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        body: new InMemoryBodyParser('{"amount":10}', 'application/json; charset=utf-8').body,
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
        { resource: 'invoices', name: 'update' },
        {
          isPublic: true,
          execute: async (_ctx, input) => {
            inputs.push(input)
            return { ...refreshResponse }
          },
        }
      )
      const http = new HttpDataFactory()
        .merge({ method: 'POST', body: new InMemoryBodyParser(body, contentType).body })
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
      { resource: 'invoices', name: 'update' },
      {
        isPublic: true,
        execute: async (_ctx, input) => {
          inputs.push(input)
          return { ...refreshResponse }
        },
      }
    )
    let bodyReads = 0
    const bodyparser = new InMemoryBodyParser('amount', 'text/plain')
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        body: () => {
          bodyReads += 1
          return bodyparser.body()
        },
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

    assert.deepEqual(inputs, ['amount'])
    assert.equal(bodyReads, 1)
  })

  test('reuse the parsed action input when the handler calls ctx.http.body()', async ({
    assert,
  }) => {
    const handlerReads: { input: unknown; body: unknown }[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'update' },
      {
        isPublic: true,
        execute: async (ctx, input) => {
          handlerReads.push({ input, body: await ctx.http?.body() })
          return { ...refreshResponse }
        },
      }
    )
    const bodyparser = new InMemoryBodyParser('{"amount":10}', 'application/json')
    const http = new HttpDataFactory().merge({ method: 'POST', body: bodyparser.body }).create()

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
  })

  test('read no body for a view', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
    )
    let bodyReads = 0
    const bodyparser = new InMemoryBodyParser('{', 'application/json')
    const http = new HttpDataFactory()
      .merge({
        body: () => {
          bodyReads += 1
          return bodyparser.body()
        },
      })
      .create()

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
    assert.equal(bodyReads, 0)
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
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async () => {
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
      { resource: 'invoices', name: 'index' },
      { isPublic: false, execute: async () => ({ ...successResponse }) }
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
      { resource: 'invoices', name: 'index' },
      { isPublic: false, execute: async () => ({ ...successResponse }) }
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
  test('pass the kind and args to the zone', async ({ assert }) => {
    const zoneContexts: Context[] = []
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', name: 'payments' },
      {
        isPublic: true,
        execute: async (ctx) => {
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
    assert.strictEqual(zoneContexts[0]?.http, http)
  })

  test('read no body for a zone', async ({ assert }) => {
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', name: 'payments' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
    )
    let bodyReads = 0
    const bodyparser = new InMemoryBodyParser('{', 'application/json')
    const http = new HttpDataFactory()
      .merge({
        body: () => {
          bodyReads += 1
          return bodyparser.body()
        },
      })
      .create()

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
    assert.equal(bodyReads, 0)
  })

  test('call the action with its args and the body as its input', async ({ assert }) => {
    const calls: { args: string[]; input: unknown }[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'approve' },
      {
        isPublic: true,
        execute: async (ctx, input) => {
          calls.push({ args: ctx.args, input })
          return { ...refreshResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        body: new InMemoryBodyParser('{"note":"Paid"}', 'application/json').body,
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

    assert.deepEqual(calls, [{ args: ['7'], input: { note: 'Paid' } }])
  })

  test('pass route arguments to middleware', async ({ assert }) => {
    const middlewareArgs: string[][] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'show' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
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
    let lookupCount = 0
    const resolver = {
      resolve: async () => {
        lookupCount += 1
        return null
      },
    }
    const app = new App(resolver, { manifest: appManifest })

    const reply = new HttpKernel(app, {
      middleware: [refuse],
      onError: (reportedError) => {
        throw reportedError
      },
    }).manifest()

    assert.equal(reply.status, 200)
    assert.deepEqual(stack, [])
    assert.equal(lookupCount, 0)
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

  test('return 404 for an unknown action without reading the body', async ({ assert }) => {
    let bodyReads = 0
    const bodyparser = new InMemoryBodyParser('{', 'application/json')
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        body: () => {
          bodyReads += 1
          return bodyparser.body()
        },
      })
      .create()

    const reply = await new HttpKernel(new App(new InMemoryResolver()), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, { kind: 'action', resource: 'invoices', name: 'missing', args: [] })

    assert.equal(reply.status, 404)
    assert.equal(bodyReads, 0)
  })
})

test.group('HttpKernel | replies', () => {
  test('return the response status, Backlit media type and JSON body', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async () => ({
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
      { resource: 'invoices', name: 'import' },
      {
        isPublic: true,
        async *execute() {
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
            { resource: 'invoices', name: 'index' },
            { isPublic: true, execute: async () => ({ ...successResponse }) }
          ),
          address: {
            kind: 'view',
            resource: 'invoices',
            name: 'index',
            args: [],
          } as HandlerAddress,
        }),
      },
      {
        source: 'a view',
        setup: (failure: Error) => ({
          middleware: [] as Middleware[],
          resolver: new InMemoryResolver().addView(
            { resource: 'invoices', name: 'index' },
            {
              isPublic: true,
              execute: async () => {
                throw failure
              },
            }
          ),
          address: {
            kind: 'view',
            resource: 'invoices',
            name: 'index',
            args: [],
          } as HandlerAddress,
        }),
      },
      {
        source: 'an action',
        setup: (failure: Error) => ({
          middleware: [] as Middleware[],
          resolver: new InMemoryResolver().addAction(
            { resource: 'invoices', name: 'delete' },
            {
              isPublic: true,
              execute: async () => {
                throw failure
              },
            }
          ),
          address: {
            kind: 'action',
            resource: 'invoices',
            name: 'delete',
            args: [],
          } as HandlerAddress,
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
      { resource: 'invoices', name: 'import' },
      {
        isPublic: true,
        execute: async function* () {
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
      { resource: 'invoices', name: 'import' },
      {
        isPublic: true,
        execute: async function* () {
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
        { resource: 'invoices', name: 'update' },
        { isPublic: true, execute: async () => ({ ...refreshResponse }) }
      )

      const reply = await new HttpKernel(new App(resolver), {
        middleware: [middleware],
        onError: (reportedError) => {
          reported.push(reportedError)
        },
      }).handle(
        new HttpDataFactory()
          .merge({ method: 'POST', body: new InMemoryBodyParser(body, contentType).body })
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
      resolver.resolve = () => Promise.reject(failure)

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
      resolver.resolve = () => Promise.reject(failure)

      await new HttpKernel(new App(resolver), {
        onError: (reportedError, ctx) => {
          reported.push({ error: reportedError, ctx })
        },
      }).handle(http, { kind, resource: 'invoices', name: 'index', args: [] })

      assert.lengthOf(reported, 1)
      assert.strictEqual(reported[0]?.error, failure)
      assert.instanceOf(reported[0]?.ctx, Context)
      assert.equal(reported[0]?.ctx.kind, kind)
      assert.equal(reported[0]?.ctx.resource, 'invoices')
      assert.equal(reported[0]?.ctx.name, 'index')
      assert.isFalse(reported[0]?.ctx.isPublic)
      assert.strictEqual(reported[0]?.ctx.http, http)
    })

  test('return 500 for an unexpected body parser error', async ({ assert }) => {
    const failure = new Error('socket reset')
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'update' },
      { isPublic: true, execute: async () => ({ ...refreshResponse }) }
    )
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        body: () => Promise.reject(failure),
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
      { resource: 'invoices', name: 'update' },
      { isPublic: true, execute: async () => ({ ...refreshResponse }) }
    )
    const http = new HttpDataFactory()
      .merge({ method: 'POST', body: () => Promise.reject(failure) })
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

  test('report non-serializable single responses to onError and return 500', async ({ assert }) => {
    const reported: unknown[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async () =>
          ({ ...successResponse, count: 1n }) as unknown as typeof successResponse,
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
})

test.group('HttpKernel | cookies', () => {
  test('preserve cookies set by middleware', async ({ assert }) => {
    const setThemeCookie: Middleware = async (ctx, next) => {
      ctx.http?.cookies.set('theme', 'dark')
      return next()
    }
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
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

test.group('HttpKernel | defects', () => {
  test('pass the app defect reporter to the request context', async ({ assert }) => {
    const reported: { defect: { message: string }; ctx: Context }[] = []
    let handlerCtx: Context | undefined
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async (ctx) => {
          handlerCtx = ctx
          ctx.reportDefect('Unknown tone "brand"')
          return { ...successResponse }
        },
      }
    )
    const app = new App(resolver, {
      onDefect: (defect, ctx) => {
        reported.push({ defect, ctx })
      },
    })

    await new HttpKernel(app, {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.lengthOf(reported, 1)
    assert.deepEqual(reported[0]?.defect, { message: 'Unknown tone "brand"' })
    assert.strictEqual(reported[0]?.ctx, handlerCtx)
  })

  test('return the handler reply when a defect is reported', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async (ctx) => {
          ctx.reportDefect('Unknown tone "brand"')
          return { ...successResponse }
        },
      }
    )
    const app = new App(resolver, {
      onDefect: () => {},
    })

    const reply = await new HttpKernel(app, {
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
  })

  test('fall back to console.warn when the app has no defect reporter', async ({
    assert,
    cleanup,
  }) => {
    const warnings: unknown[][] = []
    const originalWarn = console.warn
    console.warn = (...args: unknown[]) => {
      warnings.push(args)
    }
    cleanup(() => {
      console.warn = originalWarn
    })

    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async (ctx) => {
          ctx.reportDefect('Unknown tone "brand"')
          return { ...successResponse }
        },
      }
    )

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.deepEqual(warnings, [['[backlit] view "invoices.index": Unknown tone "brand"']])
  })

  test('pass the app defect reporter to the private context created for resolver errors', async ({
    assert,
  }) => {
    const failure = new Error('The resource failed to load')
    const reported: { defect: { message: string }; ctx: Context }[] = []
    let errorCtx: Context | undefined
    const resolver = new InMemoryResolver()
    resolver.resolve = () => Promise.reject(failure)
    const app = new App(resolver, {
      onDefect: (defect, ctx) => {
        reported.push({ defect, ctx })
      },
    })

    await new HttpKernel(app, {
      onError: (reportedError, ctx) => {
        /** Rethrow any unexpected error so only the simulated resolver failure reports a defect. */
        if (reportedError !== failure) {
          throw reportedError
        }
        errorCtx = ctx
        ctx.reportDefect('Defect reported during error handling')
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.lengthOf(reported, 1)
    assert.deepEqual(reported[0]?.defect, { message: 'Defect reported during error handling' })
    assert.strictEqual(reported[0]?.ctx, errorCtx)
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

  test('publish the handler kind, resource and name when the trace starts', async ({ assert }) => {
    const events = recordTraces()
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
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
      { resource: 'invoices', name: 'update' },
      {
        isPublic: true,
        execute: async () => ({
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
          body: new InMemoryBodyParser('{"amount":10}', 'application/json').body,
        })
        .create(),
      { kind: 'action', resource: 'invoices', name: 'update', args: [] }
    )

    assert.deepEqual(
      events.map(({ event }) => event),
      ['start', 'end', 'asyncStart', 'asyncEnd']
    )
    assert.include(events[3]?.data, {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      status: 422,
    })
  })

  test('record status 500 when onError handles an error from {source}')
    .with([
      {
        source: 'the resolver',
        setup: (failure: Error) => {
          const resolver = new InMemoryResolver()
          resolver.resolve = () => Promise.reject(failure)
          return {
            middleware: [] as Middleware[],
            resolver,
            http: new HttpDataFactory().merge({ method: 'POST' }).create(),
            address: {
              kind: 'view',
              resource: 'invoices',
              name: 'index',
              args: [],
            } as HandlerAddress,
          }
        },
      },
      {
        source: 'the body',
        setup: (failure: Error) => ({
          middleware: [] as Middleware[],
          resolver: new InMemoryResolver().addAction(
            { resource: 'invoices', name: 'update' },
            { isPublic: true, execute: async () => ({ ...refreshResponse }) }
          ),
          http: new HttpDataFactory()
            .merge({ method: 'POST', body: () => Promise.reject(failure) })
            .create(),
          address: {
            kind: 'action',
            resource: 'invoices',
            name: 'update',
            args: [],
          } as HandlerAddress,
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
            { resource: 'invoices', name: 'index' },
            { isPublic: true, execute: async () => ({ ...successResponse }) }
          ),
          http: new HttpDataFactory().merge({ method: 'POST' }).create(),
          address: {
            kind: 'view',
            resource: 'invoices',
            name: 'index',
            args: [],
          } as HandlerAddress,
        }),
      },
      {
        source: 'a view',
        setup: (failure: Error) => ({
          middleware: [] as Middleware[],
          resolver: new InMemoryResolver().addView(
            { resource: 'invoices', name: 'index' },
            {
              isPublic: true,
              execute: async () => {
                throw failure
              },
            }
          ),
          http: new HttpDataFactory().merge({ method: 'POST' }).create(),
          address: {
            kind: 'view',
            resource: 'invoices',
            name: 'index',
            args: [],
          } as HandlerAddress,
        }),
      },
      {
        source: 'an action',
        setup: (failure: Error) => ({
          middleware: [] as Middleware[],
          resolver: new InMemoryResolver().addAction(
            { resource: 'invoices', name: 'update' },
            {
              isPublic: true,
              execute: async () => {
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
          } as HandlerAddress,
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
        ['start', 'end', 'asyncStart', 'asyncEnd']
      )
      assert.equal(events[3]?.data.status, 500)
      assert.deepEqual(reported, [failure])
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
          { resource: 'invoices', name: 'index' },
          { isPublic: false, execute: async () => ({ ...successResponse }) }
        )
        .addAction(
          { resource: 'invoices', name: 'update' },
          { isPublic: true, execute: async () => ({ ...refreshResponse }) }
        )

      const reply = await new HttpKernel(new App(resolver), {
        onError: (reportedError) => {
          throw reportedError
        },
      }).handle(
        new HttpDataFactory()
          .merge({
            method: 'POST',
            body: new InMemoryBodyParser(body, 'application/json').body,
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

  test('end the span with status 200 when handle returns a stream', async ({ assert }) => {
    const events = recordTraces()
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'import' },
      {
        isPublic: true,
        async *execute() {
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

    assert.deepEqual(
      events.map(({ event }) => event),
      ['start', 'end', 'asyncStart', 'asyncEnd']
    )
    assert.equal(events[3]?.data.status, 200)
    await collectStream(reply.body)
  })

  test('trace and propagate errors thrown by onError', async ({ assert }) => {
    const events = recordTraces()
    const failure = new RangeError('Lost the connection to the database')
    const reporterFailure = new RangeError('The error tracker is down')
    const resolver = new InMemoryResolver()
    resolver.resolve = () => Promise.reject(failure)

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
      ['start', 'end', 'error', 'asyncStart', 'asyncEnd']
    )
    assert.strictEqual(events[2]?.data.error, reporterFailure)
  })

  test('publish the zone kind without exposing route arguments', async ({ assert }) => {
    const events = recordTraces()
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', name: 'payments' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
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
    assert.include(events.at(-1)?.data, {
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      status: 200,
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
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async () => {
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
})

test.group('HttpKernel | source zone', () => {
  test('parse x-backlit-zone without args onto ctx.sourceZone for an action', async ({
    assert,
  }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'recalculate' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...refreshResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        headers: new Headers({ 'x-backlit-zone': 'invoices/totals' }),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'recalculate',
      args: [],
    })

    assert.lengthOf(contexts, 1)
    assert.deepEqual(contexts[0]?.sourceZone, { resource: 'invoices', zone: 'totals' })
    assert.isFalse(Object.hasOwn(contexts[0]?.sourceZone ?? {}, 'args'))
  })

  test('parse x-backlit-zone with args onto ctx.sourceZone for an action', async ({ assert }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'recalculate' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...refreshResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        headers: new Headers({ 'x-backlit-zone': 'invoices/totals/42/usd' }),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'recalculate',
      args: [],
    })

    assert.lengthOf(contexts, 1)
    assert.deepEqual(contexts[0]?.sourceZone, {
      resource: 'invoices',
      zone: 'totals',
      args: ['42', 'usd'],
    })
  })

  test('percent-decode each segment of x-backlit-zone', async ({ assert }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'recalculate' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...refreshResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        headers: new Headers({
          'x-backlit-zone': 'my%20invoices/line%2Ftotals/a%2Fb/hello%20world',
        }),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'recalculate',
      args: [],
    })

    assert.lengthOf(contexts, 1)
    assert.deepEqual(contexts[0]?.sourceZone, {
      resource: 'my invoices',
      zone: 'line/totals',
      args: ['a/b', 'hello world'],
    })
  })

  test('expose ctx.sourceZone to middleware on action requests', async ({ assert }) => {
    const seenSourceZones: (Context['sourceZone'] | undefined)[] = []
    const middleware: Middleware = async (ctx, next) => {
      seenSourceZones.push(ctx.sourceZone)
      return next()
    }
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'recalculate' },
      { isPublic: true, execute: async () => ({ ...refreshResponse }) }
    )
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        headers: new Headers({ 'x-backlit-zone': 'invoices/totals/42' }),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      middleware: [middleware],
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'recalculate',
      args: [],
    })

    assert.deepEqual(seenSourceZones, [{ resource: 'invoices', zone: 'totals', args: ['42'] }])
  })

  test('omit ctx.sourceZone when x-backlit-zone is absent on an action', async ({ assert }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'recalculate' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...refreshResponse }
        },
      }
    )

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'recalculate',
      args: [],
    })

    assert.lengthOf(contexts, 1)
    assert.isUndefined(contexts[0]?.sourceZone)
  })

  test('ignore malformed x-backlit-zone header {label} on an action')
    .with([
      { label: 'empty string', value: '' },
      { label: 'single segment', value: 'invoices' },
      { label: 'leading slash without zone', value: '/totals' },
      { label: 'leading slash with resource and zone', value: '/invoices/totals' },
      { label: 'empty zone segment', value: 'invoices/' },
      { label: 'only a slash', value: '/' },
      { label: 'malformed resource encoding', value: '%ZZ/totals' },
      { label: 'malformed zone encoding', value: 'invoices/%E0%A4%A' },
      { label: 'malformed arg encoding', value: 'invoices/totals/%E0%A4%A' },
    ])
    .run(async ({ assert }, { value }) => {
      const contexts: Context[] = []
      const resolver = new InMemoryResolver().addAction(
        { resource: 'invoices', name: 'recalculate' },
        {
          isPublic: true,
          execute: async (ctx) => {
            contexts.push(ctx)
            return { ...refreshResponse }
          },
        }
      )
      const http = new HttpDataFactory()
        .merge({
          method: 'POST',
          headers: new Headers({ 'x-backlit-zone': value }),
        })
        .create()

      const reply = await new HttpKernel(new App(resolver), {
        onError: (reportedError) => {
          throw reportedError
        },
      }).handle(http, {
        kind: 'action',
        resource: 'invoices',
        name: 'recalculate',
        args: [],
      })

      assert.equal(reply.status, 200)
      assert.lengthOf(contexts, 1)
      assert.isUndefined(contexts[0]?.sourceZone)
    })

  test('omit ctx.sourceZone on {kind} requests even when x-backlit-zone is present')
    .with([{ kind: 'view' as const }, { kind: 'zone' as const }])
    .run(async ({ assert }, { kind }) => {
      const contexts: Context[] = []
      const resolver =
        kind === 'view'
          ? new InMemoryResolver().addView(
              { resource: 'invoices', name: 'show' },
              {
                isPublic: true,
                execute: async (ctx) => {
                  contexts.push(ctx)
                  return { ...successResponse }
                },
              }
            )
          : new InMemoryResolver().addZone(
              { resource: 'invoices', name: 'show' },
              {
                isPublic: true,
                execute: async (ctx) => {
                  contexts.push(ctx)
                  return { ...successResponse }
                },
              }
            )
      const http = new HttpDataFactory()
        .merge({
          headers: new Headers({ 'x-backlit-zone': 'invoices/totals/42' }),
        })
        .create()

      await new HttpKernel(new App(resolver), {
        onError: (reportedError) => {
          throw reportedError
        },
      }).handle(http, {
        kind,
        resource: 'invoices',
        name: 'show',
        args: [],
      })

      assert.lengthOf(contexts, 1)
      assert.isUndefined(contexts[0]?.sourceZone)
    })

  test('parse x-backlit-zone onto the private context passed to onError when resolving an action fails', async ({
    assert,
  }) => {
    const failure = new TypeError('Failed to import resource')
    const reported: { error: unknown; ctx: Context }[] = []
    const resolver = {
      resolve: async () => {
        throw failure
      },
    }
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        headers: new Headers({ 'x-backlit-zone': 'invoices/totals/42' }),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError, ctx) => {
        /** Rethrow any unexpected error so only the simulated resolver failure is recorded. */
        if (reportedError !== failure) {
          throw reportedError
        }
        reported.push({ error: reportedError, ctx })
      },
    }).handle(http, {
      kind: 'action',
      resource: 'invoices',
      name: 'recalculate',
      args: [],
    })

    assert.lengthOf(reported, 1)
    assert.deepEqual(reported[0]?.ctx.sourceZone, {
      resource: 'invoices',
      zone: 'totals',
      args: ['42'],
    })
  })
})

test.group('HttpKernel | handler execution', () => {
  test('leave ctx.params empty during middleware and populate it before invoking the handler', async ({
    assert,
  }) => {
    const snapshots: { stage: string; params: Record<string, string | undefined> }[] = []
    const inspect: Middleware = async (ctx, next) => {
      snapshots.push({ stage: 'middleware', params: ctx.params })
      return next()
    }
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'show' },
      {
        isPublic: true,
        params: ['id', 'tab'],
        execute: async (ctx) => {
          snapshots.push({ stage: 'handler', params: ctx.params })
          return { ...successResponse }
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      middleware: [inspect],
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      args: ['42', 'payments'],
    })

    assert.equal(reply.status, 200)
    assert.deepEqual(snapshots, [
      { stage: 'middleware', params: Object.create(null) },
      {
        stage: 'handler',
        params: Object.assign(Object.create(null), { id: '42', tab: 'payments' }),
      },
    ])
    assert.isNull(Object.getPrototypeOf(snapshots[0]?.params))
    assert.isNull(Object.getPrototypeOf(snapshots[1]?.params))
  })

  test('return 500 when a cyclic embedded zone throws RuntimeException', async ({ assert }) => {
    const selfEmbed = new HandlerExecutor(
      { kind: 'zone', resource: 'invoices', name: 'loop', args: [] },
      {
        isPublic: true,
        execute: async (childCtx) => {
          childCtx.zonesReference.track('invoices', 'loop')
          return { ...successResponse }
        },
      }
    )
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', name: 'loop' },
      {
        isPublic: true,
        execute: async (ctx) => {
          ctx.zonesReference.track('invoices', 'loop')
          const childCtx = ctx.child({
            kind: 'zone',
            resource: 'invoices',
            name: 'loop',
            args: [],
            isPublic: true,
            embedId: 'loop',
          })
          return selfEmbed.execute(childCtx)
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        const isExpectedCycleError =
          reportedError instanceof RuntimeException &&
          reportedError.message ===
            'Circular zone embed detected for "invoices.loop" (invoices.loop -> invoices.loop). Remove the cycle between embedded zones'

        /**
         * Rethrow any unexpected failure so the test only accepts the expected cycle error.
         */
        if (!isExpectedCycleError) {
          throw reportedError
        }
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'zone',
      resource: 'invoices',
      name: 'loop',
      args: [],
    })

    assert.equal(reply.status, 500)
  })

  test('report a cyclic embedded zone RuntimeException to onError', async ({ assert }) => {
    const reported: unknown[] = []
    const selfEmbed = new HandlerExecutor(
      { kind: 'zone', resource: 'invoices', name: 'loop', args: [] },
      {
        isPublic: true,
        execute: async (childCtx) => {
          childCtx.zonesReference.track('invoices', 'loop')
          return { ...successResponse }
        },
      }
    )
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', name: 'loop' },
      {
        isPublic: true,
        execute: async (ctx) => {
          ctx.zonesReference.track('invoices', 'loop')
          const childCtx = ctx.child({
            kind: 'zone',
            resource: 'invoices',
            name: 'loop',
            args: [],
            isPublic: true,
            embedId: 'loop',
          })
          return selfEmbed.execute(childCtx)
        },
      }
    )

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        reported.push(reportedError)
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'zone',
      resource: 'invoices',
      name: 'loop',
      args: [],
    })

    assert.lengthOf(reported, 1)
    assert.instanceOf(reported[0], RuntimeException)
    assert.equal(
      (reported[0] as RuntimeException).message,
      'Circular zone embed detected for "invoices.loop" (invoices.loop -> invoices.loop). Remove the cycle between embedded zones'
    )
  })
})

test.group('HttpKernel | self-handled errors and response validation', () => {
  test('convert a thrown NotFoundException into a 404 reply without calling onError', async ({
    assert,
  }) => {
    const reported: unknown[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'show' },
      {
        isPublic: true,
        execute: async () => {
          throw new NotFoundException('Invoice not found')
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (error) => {
        reported.push(error)
      },
    }).handle(new HttpDataFactory().create(), {
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      args: [],
    })

    assert.deepEqual(reply, {
      status: 404,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify({
        backlit: packageJson.version,
        type: 'error',
        status: 404,
        message: 'Invoice not found',
      }),
    })
    assert.deepEqual(reported, [])
  })

  test('convert a thrown ValidationException into a 422 reply with fields', async ({ assert }) => {
    const reported: unknown[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'approve' },
      {
        isPublic: true,
        execute: async () => {
          throw new ValidationException({ note: ['Write at least 3 characters'] })
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (error) => {
        reported.push(error)
      },
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: [],
    })

    assert.deepEqual(reply, {
      status: 422,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify({
        backlit: packageJson.version,
        type: 'error',
        status: 422,
        message: 'Validation failed',
        fields: { note: ['Write at least 3 characters'] },
      }),
    })
    assert.deepEqual(reported, [])
  })

  test('invoke custom report and handle hooks on a self-handled error', async ({ assert }) => {
    const stack: string[] = []
    const reportedToKernel: unknown[] = []
    class BillingException extends HttpException {
      static override status = 409
      static override code = 'E_BILLING_CONFLICT'

      report(error: this, ctx: Context) {
        stack.push(`report:${ctx.resource}.${ctx.name}:${error.message}`)
      }

      override handle(error: this, ctx: Context) {
        stack.push(`handle:${ctx.resource}.${ctx.name}:${error.status}`)
        return responseBuilder.error(`Conflict: ${error.message}`, error.status)
      }
    }

    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'pay' },
      {
        isPublic: true,
        execute: async () => {
          throw new BillingException('Already paid')
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (error) => {
        reportedToKernel.push(error)
      },
    }).handle(new HttpDataFactory().merge({ method: 'POST' }).create(), {
      kind: 'action',
      resource: 'invoices',
      name: 'pay',
      args: [],
    })

    assert.deepEqual(reply, {
      status: 409,
      contentType: 'application/vnd.backlit+json',
      body: JSON.stringify({
        backlit: packageJson.version,
        type: 'error',
        status: 409,
        message: 'Conflict: Already paid',
      }),
    })
    assert.deepEqual(stack, ['report:invoices.pay:Already paid', 'handle:invoices.pay:409'])
    assert.deepEqual(reportedToKernel, [])
  })

  test('emit a self-handled error as the final stream event without calling onError', async ({
    assert,
  }) => {
    const reported: unknown[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'import' },
      {
        isPublic: true,
        execute: async function* () {
          yield { ...successResponse }
          throw new HttpException('Import limit reached', { status: 429 })
        },
      }
    )

    const reply = await new HttpKernel(new App(resolver), {
      onError: (error) => {
        reported.push(error)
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
    assert.deepEqual(await collectStream(reply.body), [
      `data: {"backlit":"${packageJson.version}","type":"success","status":200}\n\n`,
      `data: {"backlit":"${packageJson.version}","type":"error","status":429,"message":"Import limit reached"}\n\n`,
    ])
    assert.deepEqual(reported, [])
  })

  test('report a RuntimeException and return 500 when middleware returns undefined instead of a Backlit response', async ({
    assert,
  }) => {
    const reported: unknown[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
    )
    const forgotReturn = (async (_ctx: Context, next: () => Promise<unknown>) => {
      await next()
    }) as unknown as Middleware

    const reply = await new HttpKernel(new App(resolver), {
      middleware: [forgotReturn],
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
    assert.instanceOf(reported[0], RuntimeException)
    assert.equal(
      (reported[0] as RuntimeException).message,
      'Handler or middleware for view "invoices.index" must return a Backlit response'
    )
  })

  test('fall back to onError and 500 when a self-handled exception throws in handle()', async ({
    assert,
  }) => {
    const reported: unknown[] = []
    class BrokenException extends HttpException {
      override handle(): never {
        throw new Error('Failed to build error response')
      }
    }
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async () => {
          throw new BrokenException('Original failure')
        },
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
    assert.instanceOf(reported[0], Error)
    assert.equal((reported[0] as Error).message, 'Failed to build error response')
  })
})

test.group('HttpKernel | URL state and embed ID', () => {
  test('populate ctx.state from v[...] and ctx.embedStates from e[...] on view requests', async ({
    assert,
  }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...successResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        url: new URL(
          'http://localhost/backlit/views/invoices/index?utm=ad&v[page]=2&v[status]=paid&v[status]=open&e[totals][currency]=USD'
        ),
        headers: new Headers({ 'x-backlit-embed-id': 'ignored' }),
      })
      .create()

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

    assert.lengthOf(contexts, 1)
    assert.isUndefined(contexts[0]?.embedId)
    assert.deepEqual(
      contexts[0]?.state,
      Object.assign(Object.create(null), { page: '2', status: ['paid', 'open'] })
    )
    assert.deepEqual(
      contexts[0]?.embedStates,
      Object.assign(Object.create(null), {
        totals: Object.assign(Object.create(null), { currency: 'USD' }),
      })
    )
  })

  test('route x-backlit-embed-id onto ctx.embedId and slice ctx.state from e[embedId] on zone requests', async ({
    assert,
  }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', name: 'totals' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...successResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        url: new URL(
          'http://localhost/backlit/zones/invoices/totals/42?v[page]=9&e[right_panel][currency]=EUR&e[left_panel][currency]=USD'
        ),
        headers: new Headers({ 'x-backlit-embed-id': 'right_panel' }),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: ['42'],
    })

    assert.lengthOf(contexts, 1)
    assert.equal(contexts[0]?.embedId, 'right_panel')
    assert.deepEqual(contexts[0]?.state, Object.assign(Object.create(null), { currency: 'EUR' }))
    assert.deepEqual(
      contexts[0]?.embedStates,
      Object.assign(Object.create(null), {
        right_panel: Object.assign(Object.create(null), { currency: 'EUR' }),
        left_panel: Object.assign(Object.create(null), { currency: 'USD' }),
      })
    )
  })

  test('default ctx.state to an empty null-prototype object when e has no entry for x-backlit-embed-id', async ({
    assert,
  }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', name: 'totals' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...successResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        url: new URL('http://localhost/backlit/zones/invoices/totals?e[other][currency]=USD'),
        headers: new Headers({ 'x-backlit-embed-id': 'missing_panel' }),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: [],
    })

    assert.lengthOf(contexts, 1)
    assert.equal(contexts[0]?.embedId, 'missing_panel')
    assert.deepEqual(Object.keys(contexts[0]?.state ?? {}), [])
    assert.isNull(Object.getPrototypeOf(contexts[0]?.state))
    assert.deepEqual(
      contexts[0]?.embedStates,
      Object.assign(Object.create(null), {
        other: Object.assign(Object.create(null), { currency: 'USD' }),
      })
    )
  })

  test('fall back to the default hashed embedId when x-backlit-embed-id is absent on a zone request', async ({
    assert,
  }) => {
    const expectedEmbedId = EmbedId.fromAddress({
      resource: 'invoices',
      zone: 'totals',
      args: ['42'],
    }).toString()
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', name: 'totals' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...successResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        url: new URL(
          `http://localhost/backlit/zones/invoices/totals/42?e[${expectedEmbedId}][currency]=GBP`
        ),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: ['42'],
    })

    assert.lengthOf(contexts, 1)
    assert.equal(contexts[0]?.embedId, expectedEmbedId)
    assert.deepEqual(contexts[0]?.state, Object.assign(Object.create(null), { currency: 'GBP' }))
  })

  test('ignore malformed x-backlit-embed-id ({label}) and fall back to the default hashed embedId')
    .with([
      { label: 'empty string', value: '' },
      { label: 'whitespace', value: 'left panel' },
      { label: 'slash', value: 'invoices/totals' },
      { label: 'dot', value: 'invoices.totals' },
      { label: 'brackets', value: 'panel[0]' },
      { label: 'colon', value: 'panel:1' },
      { label: 'non-ASCII character', value: 'café' },
    ])
    .run(async ({ assert }, { value }) => {
      const expectedEmbedId = EmbedId.fromAddress({
        resource: 'invoices',
        zone: 'totals',
        args: ['42'],
      }).toString()
      const contexts: Context[] = []
      const resolver = new InMemoryResolver().addZone(
        { resource: 'invoices', name: 'totals' },
        {
          isPublic: true,
          execute: async (ctx) => {
            contexts.push(ctx)
            return { ...successResponse }
          },
        }
      )
      const http = new HttpDataFactory()
        .merge({
          url: new URL(
            `http://localhost/backlit/zones/invoices/totals/42?e[${expectedEmbedId}][currency]=JPY`
          ),
          headers: new Headers({ 'x-backlit-embed-id': value }),
        })
        .create()

      const reply = await new HttpKernel(new App(resolver), {
        onError: (reportedError) => {
          throw reportedError
        },
      }).handle(http, {
        kind: 'zone',
        resource: 'invoices',
        name: 'totals',
        args: ['42'],
      })

      assert.equal(reply.status, 200)
      assert.lengthOf(contexts, 1)
      assert.equal(contexts[0]?.embedId, expectedEmbedId)
      assert.deepEqual(contexts[0]?.state, Object.assign(Object.create(null), { currency: 'JPY' }))
    })

  test('leave ctx.state and ctx.embedStates empty and omit ctx.embedId on action requests', async ({
    assert,
  }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'approve' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...refreshResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        url: new URL(
          'http://localhost/backlit/actions/invoices/approve?v[page]=2&e[totals][currency]=USD'
        ),
        headers: new Headers({ 'x-backlit-embed-id': 'totals' }),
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
      args: [],
    })

    assert.lengthOf(contexts, 1)
    assert.isUndefined(contexts[0]?.embedId)
    assert.deepEqual(Object.keys(contexts[0]?.state ?? {}), [])
    assert.deepEqual(Object.keys(contexts[0]?.embedStates ?? {}), [])
  })

  test('expose parsed ctx.state, ctx.embedStates and ctx.embedId to middleware', async ({
    assert,
  }) => {
    const seen: {
      embedId: string | undefined
      state: Context['state']
      embedStates: Context['embedStates']
    }[] = []
    const middleware: Middleware = async (ctx, next) => {
      seen.push({ embedId: ctx.embedId, state: ctx.state, embedStates: ctx.embedStates })
      return next()
    }
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', name: 'totals' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
    )
    const http = new HttpDataFactory()
      .merge({
        url: new URL('http://localhost/backlit/zones/invoices/totals?e[summary][page]=4'),
        headers: new Headers({ 'x-backlit-embed-id': 'summary' }),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      middleware: [middleware],
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: [],
    })

    assert.deepEqual(seen, [
      {
        embedId: 'summary',
        state: Object.assign(Object.create(null), { page: '4' }),
        embedStates: Object.assign(Object.create(null), {
          summary: Object.assign(Object.create(null), { page: '4' }),
        }),
      },
    ])
  })

  test('populate URL state and embedId on the fallback context passed to onError when resolving fails', async ({
    assert,
  }) => {
    const failure = new TypeError('Failed to import resource')
    const reported: Context[] = []
    const resolver = {
      resolve: async () => {
        throw failure
      },
    }
    const http = new HttpDataFactory()
      .merge({
        url: new URL('http://localhost/backlit/zones/invoices/totals?e[panel][page]=5'),
        headers: new Headers({ 'x-backlit-embed-id': 'panel' }),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError, ctx) => {
        /** Rethrow any unexpected error so only the simulated resolver failure is recorded. */
        if (reportedError !== failure) {
          throw reportedError
        }
        reported.push(ctx)
      },
    }).handle(http, {
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: [],
    })

    assert.lengthOf(reported, 1)
    assert.equal(reported[0]?.embedId, 'panel')
    assert.deepEqual(reported[0]?.state, Object.assign(Object.create(null), { page: '5' }))
  })

  test('parse nested bracket objects and percent-encoded bracket keys identically without double-decoding values', async ({
    assert,
  }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...successResponse }
        },
      }
    )
    const kernel = new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    })

    await kernel.handle(
      new HttpDataFactory()
        .merge({
          url: new URL(
            'http://localhost/backlit/views/invoices/index?v[filter][currency]=USD&v[filter][tags]=vip&v[filter][tags]=urgent&v[encoded]=a%5Bb%5D&v[double]=%255B&e[totals][filter][min]=100'
          ),
        })
        .create(),
      { kind: 'view', resource: 'invoices', name: 'index', args: [] }
    )
    await kernel.handle(
      new HttpDataFactory()
        .merge({
          url: new URL(
            'http://localhost/backlit/views/invoices/index?v%5Bfilter%5D%5Bcurrency%5D=USD&v%5Bfilter%5D%5Btags%5D=vip&v%5Bfilter%5D%5Btags%5D=urgent&v%5Bencoded%5D=a%5Bb%5D&v%5Bdouble%5D=%255B&e%5Btotals%5D%5Bfilter%5D%5Bmin%5D=100'
          ),
        })
        .create(),
      { kind: 'view', resource: 'invoices', name: 'index', args: [] }
    )

    assert.lengthOf(contexts, 2)
    assert.deepEqual(contexts[1]?.state, contexts[0]?.state)
    assert.deepEqual(contexts[1]?.embedStates, contexts[0]?.embedStates)
    assert.deepEqual(
      contexts[0]?.state,
      Object.assign(Object.create(null), {
        filter: Object.assign(Object.create(null), {
          currency: 'USD',
          tags: ['vip', 'urgent'],
        }),
        encoded: 'a[b]',
        double: '%5B',
      })
    )
  })

  test('preserve all-digit embed IDs as string keys in embedStates and route zone state to them', async ({
    assert,
  }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', name: 'totals' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...successResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        url: new URL(
          'http://localhost/backlit/zones/invoices/totals?e[0123456789][page]=2&e[1234567890][page]=3&e[0][page]=4'
        ),
        headers: new Headers({ 'x-backlit-embed-id': '1234567890' }),
      })
      .create()

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(http, {
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: [],
    })

    assert.lengthOf(contexts, 1)
    assert.isNull(Object.getPrototypeOf(contexts[0]?.embedStates))
    assert.deepEqual(contexts[0]?.state, Object.assign(Object.create(null), { page: '3' }))
    assert.deepEqual(
      contexts[0]?.embedStates['0123456789'],
      Object.assign(Object.create(null), { page: '2' })
    )
    assert.deepEqual(
      contexts[0]?.embedStates['1234567890'],
      Object.assign(Object.create(null), { page: '3' })
    )
    assert.deepEqual(
      contexts[0]?.embedStates['0'],
      Object.assign(Object.create(null), { page: '4' })
    )
  })

  test('strip prototype keys and build null-prototype state records without polluting Object.prototype', async ({
    assert,
  }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...successResponse }
        },
      }
    )
    const http = new HttpDataFactory()
      .merge({
        url: new URL(
          'http://localhost/backlit/views/invoices/index?v[__proto__][polluted]=1&v[constructor][prototype][polluted]=2&v[prototype]=3&v[filter][__proto__]=4&v[filter][constructor]=5&v[filter][prototype]=6&v[filter][safe]=ok&v[onlyForbidden][constructor]=1&e[__proto__][page]=1&e[][page]=1&e[onlyForbidden][constructor]=1&e[totals][constructor]=2&e[totals][safe]=yes'
        ),
      })
      .create()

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

    const ctx = contexts[0]
    assert.isDefined(ctx)
    assert.isUndefined(({} as Record<string, unknown>).polluted)
    assert.isNull(Object.getPrototypeOf(ctx?.state))
    assert.isNull(Object.getPrototypeOf(ctx?.state.filter))
    assert.isNull(Object.getPrototypeOf(ctx?.embedStates))
    assert.isNull(Object.getPrototypeOf(ctx?.embedStates.totals))
    assert.isFalse(Object.hasOwn(ctx?.state ?? {}, '__proto__'))
    assert.isFalse(Object.hasOwn(ctx?.state ?? {}, 'constructor'))
    assert.isFalse(Object.hasOwn(ctx?.state ?? {}, 'prototype'))
    assert.isUndefined(ctx?.state.onlyForbidden)
    assert.deepEqual(ctx?.state.filter, Object.assign(Object.create(null), { safe: 'ok' }))
    assert.isUndefined(ctx?.embedStates.page)
    assert.isUndefined(ctx?.embedStates[''])
    assert.isUndefined(ctx?.embedStates.onlyForbidden)
    assert.deepEqual(ctx?.embedStates.totals, Object.assign(Object.create(null), { safe: 'yes' }))
  })

  test('default ctx.state and ctx.embedStates to empty null-prototype objects when the query string is empty', async ({
    assert,
  }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...successResponse }
        },
      }
    )

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(
      new HttpDataFactory()
        .merge({ url: new URL('http://localhost/backlit/views/invoices/index') })
        .create(),
      { kind: 'view', resource: 'invoices', name: 'index', args: [] }
    )

    assert.lengthOf(contexts, 1)
    assert.deepEqual(Object.keys(contexts[0]?.state ?? {}), [])
    assert.deepEqual(Object.keys(contexts[0]?.embedStates ?? {}), [])
    assert.isNull(Object.getPrototypeOf(contexts[0]?.state))
    assert.isNull(Object.getPrototypeOf(contexts[0]?.embedStates))
  })

  test('preserve Object.prototype property names and omit non-string array entries in URL state', async ({
    assert,
  }) => {
    const contexts: Context[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(ctx)
          return { ...successResponse }
        },
      }
    )

    await new HttpKernel(new App(resolver), {
      onError: (reportedError) => {
        throw reportedError
      },
    }).handle(
      new HttpDataFactory()
        .merge({
          url: new URL(
            'http://localhost/backlit/views/invoices/index?v[toString]=hello&v[valueOf]=one&v[valueOf]=two&v[items][0][name]=ignored'
          ),
        })
        .create(),
      { kind: 'view', resource: 'invoices', name: 'index', args: [] }
    )

    assert.lengthOf(contexts, 1)
    assert.deepEqual(
      contexts[0]?.state,
      Object.assign(Object.create(null), {
        toString: 'hello',
        valueOf: ['one', 'two'],
      })
    )
  })

  test('ignore scalar and non-object root values under v and e ({label})')
    .with([
      { label: 'scalar v', query: 'v=scalar' },
      { label: 'repeated scalar v', query: 'v=a&v=b' },
      { label: 'scalar e', query: 'e=scalar' },
      { label: 'scalar embed entry', query: 'e[totals]=scalar' },
    ])
    .run(async ({ assert }, { query }) => {
      const contexts: Context[] = []
      const resolver = new InMemoryResolver().addView(
        { resource: 'invoices', name: 'index' },
        {
          isPublic: true,
          execute: async (ctx) => {
            contexts.push(ctx)
            return { ...successResponse }
          },
        }
      )

      await new HttpKernel(new App(resolver), {
        onError: (reportedError) => {
          throw reportedError
        },
      }).handle(
        new HttpDataFactory()
          .merge({ url: new URL(`http://localhost/backlit/views/invoices/index?${query}`) })
          .create(),
        { kind: 'view', resource: 'invoices', name: 'index', args: [] }
      )

      assert.lengthOf(contexts, 1)
      assert.deepEqual(Object.keys(contexts[0]?.state ?? {}), [])
      assert.deepEqual(Object.keys(contexts[0]?.embedStates ?? {}), [])
      assert.isNull(Object.getPrototypeOf(contexts[0]?.state))
      assert.isNull(Object.getPrototypeOf(contexts[0]?.embedStates))
    })
})
