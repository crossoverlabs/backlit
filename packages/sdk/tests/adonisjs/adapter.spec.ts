/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { setImmediate } from 'node:timers/promises'
import { MultipartFile } from '@adonisjs/core/bodyparser'
import { HttpContext } from '@adonisjs/core/http'
import { test } from '@japa/runner'
import { InvalidArgumentsException } from '@poppinss/exception'
import { Context as CallContext, HttpData } from '@usebacklit/foundation'

import {
  CALL_ROUTES,
  error,
  redirect,
  setCookie,
  startAdonisJsApp,
  streamOf,
  success,
  VERSION,
} from '../helpers/adonisjs.ts'
import { FakeResolver } from '../helpers/resolver.ts'
import { isStream, type Context, type Middleware } from '../../src/main.ts'
import { adonisContext } from '../../src/adonisjs/main.ts'

test.group('AdonisJS adapter | routes', () => {
  test('render a view at GET /backlit/views/:resource/:view', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => success() }
    )
    const { url } = await startAdonisJsApp({ resolver })

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'application/vnd.backlit+json')
    assert.deepEqual(await response.json(), success())
  })

  test('invoke an action at POST /backlit/actions/:resource/:action', async ({ assert }) => {
    const inputs: unknown[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'archive' },
      {
        isPublic: true,
        call: async (_ctx, input) => {
          inputs.push(input)
          return success()
        },
      }
    )
    const { url } = await startAdonisJsApp({ resolver })

    const response = await fetch(`${url}/backlit/actions/invoices/archive`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ids: [1, 2] }),
    })

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), success())
    assert.deepEqual(inputs, [{ ids: [1, 2] }])
  })

  test('add the routes under the prefix that the options give', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => success() }
    )
    const { url } = await startAdonisJsApp({ resolver, adapter: { prefix: '/admin' } })

    const prefixed = await fetch(`${url}/admin/views/invoices/index`)
    const unprefixed = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(prefixed.status, 200)
    assert.deepEqual(await prefixed.json(), success())
    assert.equal(unprefixed.status, 404)
    assert.notEqual(unprefixed.headers.get('content-type'), 'application/vnd.backlit+json')
  })

  test('give the manifest of the app at GET /backlit/manifest', async ({ assert }) => {
    const home = { resource: 'invoices', view: 'index' }
    const manifest = {
      backlit: '0.0.0',
      title: 'Acme admin',
      home,
      navigation: [{ label: 'Invoices', to: home }],
    }
    const { url } = await startAdonisJsApp({ resolver: new FakeResolver(), manifest })

    const response = await fetch(`${url}/backlit/manifest`)

    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'application/vnd.backlit+json')
    assert.deepEqual(await response.json(), { ...manifest, backlit: VERSION })
  })

  test('run no middleware for the manifest', async ({ assert }) => {
    const stack: string[] = []
    const toLogin: Middleware = async () => {
      stack.push('toLogin')
      return redirect('auth', 'login')
    }
    const home = { resource: 'invoices', view: 'index' }
    const manifest = { backlit: '0.0.0', title: 'Acme admin', home, navigation: [] }
    const { url } = await startAdonisJsApp({
      resolver: new FakeResolver(),
      manifest,
      adapter: { middleware: [toLogin] },
    })

    const response = await fetch(`${url}/backlit/manifest`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { ...manifest, backlit: VERSION })
    assert.deepEqual(stack, [])
  })

  test('give an error response with status 404 when the app has no manifest', async ({
    assert,
  }) => {
    const { url } = await startAdonisJsApp({ resolver: new FakeResolver() })

    const response = await fetch(`${url}/backlit/manifest`)

    assert.equal(response.status, 404)
    assert.equal(response.headers.get('content-type'), 'application/vnd.backlit+json')
    assert.deepEqual(await response.json(), error(404, 'No manifest'))
  })

  test('render a zone at GET /backlit/zones/:resource/:zone', async ({ assert }) => {
    const resolver = new FakeResolver().addZone(
      { resource: 'invoices', zone: 'totals' },
      { isPublic: true, call: async () => success() }
    )
    const { url } = await startAdonisJsApp({ resolver })

    const response = await fetch(`${url}/backlit/zones/invoices/totals`)

    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'application/vnd.backlit+json')
    assert.deepEqual(await response.json(), success())
  })

  test('give the header x-backlit-zone-id to the zone', async ({ assert }) => {
    const zoneIds: (string | null | undefined)[] = []
    const resolver = new FakeResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      {
        isPublic: true,
        params: ['id'],
        call: async (ctx) => {
          zoneIds.push(ctx.http?.headers.get('x-backlit-zone-id'))
          return success()
        },
      }
    )
    const { url } = await startAdonisJsApp({ resolver })

    await fetch(`${url}/backlit/zones/invoices/payments/7`, {
      headers: { 'x-backlit-zone-id': 'invoices_payments_7' },
    })

    assert.deepEqual(zoneIds, ['invoices_payments_7'])
  })

  test('invoke an action with args and give it the body', async ({ assert }) => {
    const calls: { args: string[]; input: unknown }[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'approve' },
      {
        isPublic: true,
        params: ['id'],
        call: async (ctx, input) => {
          calls.push({ args: ctx.args, input })
          return success()
        },
      }
    )
    const { url } = await startAdonisJsApp({ resolver })

    const response = await fetch(`${url}/backlit/actions/invoices/approve/7`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ note: 'Paid' }),
    })

    assert.equal(response.status, 200)
    assert.deepEqual(calls, [{ args: ['7'], input: { note: 'Paid' } }])
  })
})

test.group('AdonisJS adapter | args', () => {
  test('reach the {kind} of no params at a path with no args')
    .with(CALL_ROUTES)
    .run(async ({ assert }, { kind, segment, init }) => {
      const seen: { args: string[]; params: Record<string, string | undefined> }[] = []
      const resolver = new FakeResolver().add(
        kind,
        { resource: 'invoices', name: 'show' },
        {
          isPublic: true,
          call: async (ctx) => {
            seen.push({ args: ctx.args, params: { ...ctx.params } })
            return success()
          },
        }
      )
      const { url } = await startAdonisJsApp({ resolver })

      const response = await fetch(`${url}/backlit/${segment}/invoices/show`, init)

      assert.equal(response.status, 200)
      assert.deepEqual(seen, [{ args: [], params: {} }])
    })

  test('give the {kind} one arg for each path segment, in their order')
    .with(CALL_ROUTES)
    .run(async ({ assert }, { kind, segment, init }) => {
      const seen: { args: string[]; params: Record<string, string | undefined> }[] = []
      const resolver = new FakeResolver().add(
        kind,
        { resource: 'invoices', name: 'show' },
        {
          isPublic: true,
          params: ['id', 'line'],
          call: async (ctx) => {
            seen.push({ args: ctx.args, params: { ...ctx.params } })
            return success()
          },
        }
      )
      const { url } = await startAdonisJsApp({ resolver })

      const response = await fetch(`${url}/backlit/${segment}/invoices/show/42/7`, init)

      assert.equal(response.status, 200)
      assert.deepEqual(seen, [{ args: ['42', '7'], params: { id: '42', line: '7' } }])
    })

  test('give the {kind} an arg with an encoded / as one arg')
    .with(CALL_ROUTES)
    .run(async ({ assert }, { kind, segment, init }) => {
      const seen: string[][] = []
      const resolver = new FakeResolver().add(
        kind,
        { resource: 'invoices', name: 'show' },
        {
          isPublic: true,
          params: ['path'],
          call: async (ctx) => {
            seen.push(ctx.args)
            return success()
          },
        }
      )
      const { url } = await startAdonisJsApp({ resolver })

      const response = await fetch(
        `${url}/backlit/${segment}/invoices/show/${encodeURIComponent('reports/2026')}`,
        init
      )

      assert.equal(response.status, 200)
      assert.deepEqual(seen, [['reports/2026']])
    })

  test('give an error response with status 404 for {count} args to the {kind} of one param')
    .with([
      ...CALL_ROUTES.map((call) => ({ ...call, count: 'no', args: '' })),
      ...CALL_ROUTES.map((call) => ({ ...call, count: 'two', args: '/42/7' })),
    ])
    .run(async ({ assert }, { kind, segment, init, args }) => {
      let ran = false
      const resolver = new FakeResolver().add(
        kind,
        { resource: 'invoices', name: 'show' },
        {
          isPublic: true,
          params: ['id'],
          call: async () => {
            ran = true
            return success()
          },
        }
      )
      const { url } = await startAdonisJsApp({ resolver })

      const response = await fetch(`${url}/backlit/${segment}/invoices/show${args}`, init)

      assert.equal(response.status, 404)
      assert.deepEqual(await response.json(), error(404, `Unknown ${kind} "invoices.show"`))
      assert.isFalse(ran)
    })
})

test.group('AdonisJS adapter | prefix', () => {
  test('add a / at the start of a prefix that has none', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => success() }
    )
    const { url } = await startAdonisJsApp({ resolver, adapter: { prefix: 'backlit/' } })

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), success())
  })

  test('remove each / at the end of the prefix', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => success() }
    )
    const { url } = await startAdonisJsApp({ resolver, adapter: { prefix: '/backlit//' } })

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), success())
  })

  test('refuse a prefix that is empty after the normalization')
    .with(['', '/'])
    .run(async ({ assert }, prefix) => {
      await assert.rejects(
        () => startAdonisJsApp({ resolver: new FakeResolver(), adapter: { prefix } }),
        InvalidArgumentsException,
        'Invalid AdonisJS adapter options. "prefix" must not be empty'
      )
    })
})

test.group('AdonisJS adapter | responses', () => {
  test('write a stream as one SSE event for each response', async ({ assert }) => {
    const resolver = new FakeResolver().addAction(
      { resource: 'orders', action: 'import' },
      { isPublic: true, call: () => streamOf(success(), success(), redirect('orders', 'index')) }
    )
    const { url } = await startAdonisJsApp({ resolver })

    const response = await fetch(`${url}/backlit/actions/orders/import`, { method: 'POST' })

    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'text/event-stream')
    assert.equal(response.headers.get('cache-control'), 'no-cache')
    assert.equal(
      await response.text(),
      [success(), success(), redirect('orders', 'index')]
        .map((item) => `data: ${JSON.stringify(item)}\n\n`)
        .join('')
    )
  })

  test('stop the stream of an action at its next event when the client disconnects', async ({
    assert,
  }) => {
    const stopped = Promise.withResolvers<void>()
    async function* progress() {
      try {
        while (true) {
          /**
           * An action awaits its work between two events. A loop with no
           * await never gives Node.js a turn to see that the client left.
           */
          await setImmediate()
          yield success()
        }
      } finally {
        stopped.resolve()
      }
    }
    const resolver = new FakeResolver().addAction(
      { resource: 'orders', action: 'import' },
      { isPublic: true, call: () => progress() }
    )
    const { url } = await startAdonisJsApp({ resolver })
    const controller = new AbortController()

    const response = await fetch(`${url}/backlit/actions/orders/import`, {
      method: 'POST',
      signal: controller.signal,
    })
    if (response.body === null) {
      throw new TypeError('The stream of the action has no body')
    }
    const first = await response.body.getReader().read()
    controller.abort()
    await stopped.promise

    assert.equal(
      new TextDecoder().decode(first.value).split('\n\n')[0],
      `data: ${JSON.stringify(success())}`
    )
  })

  test('give a guest the redirect of a middleware', async ({ assert }) => {
    const guestsToLogin: Middleware = async (ctx, next) => {
      const result = await next()
      if (!isStream(result) && result.type === 'error' && result.status === 401) {
        return ctx.protocol === 'backlit' ? redirect('auth', 'login') : result
      }
      return result
    }
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: false, call: async () => success() }
    )
    const { url } = await startAdonisJsApp({ resolver, adapter: { middleware: [guestsToLogin] } })

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), redirect('auth', 'login'))
  })
})

test.group('AdonisJS adapter | ctx.http', () => {
  test('give the method, the URL, the headers and the IP address of AdonisJS', async ({
    assert,
  }) => {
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
    const { url } = await startAdonisJsApp({ resolver })

    await fetch(`${url}/backlit/views/invoices/index?page=2`, { headers: { 'X-Request-Id': 'r1' } })

    const http = seen[0]?.http
    assert.equal(http?.method, 'GET')
    assert.equal(http?.url.href, `${url}/backlit/views/invoices/index?page=2`)
    assert.equal(http?.headers.get('x-request-id'), 'r1')
    assert.equal(http?.ip, '127.0.0.1')
  })

  test('set a cookie from an action with the signing and the defaults of AdonisJS', async ({
    assert,
  }) => {
    const resolver = new FakeResolver().addAction(
      { resource: 'auth', action: 'login' },
      {
        isPublic: true,
        call: async (ctx) => {
          ctx.http?.cookies.set('session', 'user-1', { path: '/' })
          return success()
        },
      }
    )
    const { url } = await startAdonisJsApp({ resolver })

    const response = await fetch(`${url}/backlit/actions/auth/login`, { method: 'POST' })

    const cookie = setCookie(response, 'session')
    assert.isDefined(cookie)
    assert.notMatch(cookie ?? '', /^session=user-1;/)
    assert.include(cookie ?? '', 'Max-Age=7200')
    assert.include(cookie ?? '', 'Path=/')
    assert.include(cookie ?? '', 'SameSite=Lax')
  })

  test('read a cookie that AdonisJS signed', async ({ assert }) => {
    const sessions: (string | null | undefined)[] = []
    const resolver = new FakeResolver()
      .addAction(
        { resource: 'auth', action: 'login' },
        {
          isPublic: true,
          call: async (ctx) => {
            ctx.http?.cookies.set('session', 'user-1')
            return success()
          },
        }
      )
      .addView(
        { resource: 'invoices', view: 'index' },
        {
          isPublic: true,
          call: async (ctx) => {
            sessions.push(ctx.http?.cookies.get('session'))
            return success()
          },
        }
      )
    const { url } = await startAdonisJsApp({ resolver })

    const login = await fetch(`${url}/backlit/actions/auth/login`, { method: 'POST' })
    const signed = setCookie(login, 'session')?.split(';')[0] ?? ''
    await fetch(`${url}/backlit/views/invoices/index`, { headers: { cookie: signed } })
    await fetch(`${url}/backlit/views/invoices/index`, { headers: { cookie: 'session=user-1' } })

    assert.deepEqual(sessions, ['user-1', null])
  })

  test('delete a cookie through AdonisJS', async ({ assert }) => {
    const resolver = new FakeResolver().addAction(
      { resource: 'auth', action: 'logout' },
      {
        isPublic: true,
        call: async (ctx) => {
          ctx.http?.cookies.delete('session', { path: '/' })
          return success()
        },
      }
    )
    const { url } = await startAdonisJsApp({ resolver })

    const response = await fetch(`${url}/backlit/actions/auth/logout`, { method: 'POST' })

    const cookie = setCookie(response, 'session')
    assert.match(cookie ?? '', /^session=;/)
    assert.include(cookie ?? '', 'Expires=Thu, 01 Jan 1970')
  })
})

test.group('AdonisJS adapter | body', () => {
  test('give the action a JSON body as the body parser of AdonisJS read it', async ({ assert }) => {
    const inputs: unknown[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'orders', action: 'create' },
      {
        isPublic: true,
        call: async (_ctx, input) => {
          inputs.push(input)
          return success()
        },
      }
    )
    const { url } = await startAdonisJsApp({ resolver })

    await fetch(`${url}/backlit/actions/orders/create`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'a@example.com', customer: { name: 'Ada' }, tags: ['new'] }),
    })

    assert.deepEqual(inputs, [{ email: 'a@example.com', customer: { name: 'Ada' }, tags: ['new'] }])
  })

  test('give the action a form body with its nested and repeated fields as objects and lists', async ({
    assert,
  }) => {
    const inputs: unknown[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'orders', action: 'create' },
      {
        isPublic: true,
        call: async (_ctx, input) => {
          inputs.push(input)
          return success()
        },
      }
    )
    const { url } = await startAdonisJsApp({ resolver })

    await fetch(`${url}/backlit/actions/orders/create`, {
      method: 'POST',
      body: new URLSearchParams([
        ['email', 'a@example.com'],
        ['tags', 'new'],
        ['tags', 'paid'],
        ['customer[name]', 'Ada'],
        ['lines[0][sku]', 'A1'],
        ['lines[1][sku]', 'B2'],
      ]),
    })

    assert.deepEqual(inputs, [
      {
        email: 'a@example.com',
        tags: ['new', 'paid'],
        customer: { name: 'Ada' },
        lines: [{ sku: 'A1' }, { sku: 'B2' }],
      },
    ])
  })

  test('give the action a multipart body with its field, and its file as a MultipartFile', async ({
    assert,
  }) => {
    const inputs: unknown[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'orders', action: 'create' },
      {
        isPublic: true,
        call: async (_ctx, input) => {
          inputs.push(input)
          return success()
        },
      }
    )
    const { url } = await startAdonisJsApp({ resolver })
    const body = new FormData()
    body.append('email', 'a@example.com')
    body.append('receipt', new File(['paid'], 'receipt.txt', { type: 'text/plain' }))

    await fetch(`${url}/backlit/actions/orders/create`, { method: 'POST', body })

    assert.lengthOf(inputs, 1)
    const input = inputs[0] as { email: unknown; receipt: unknown }
    assert.equal(input.email, 'a@example.com')
    assert.instanceOf(input.receipt, MultipartFile)
    assert.equal((input.receipt as MultipartFile).clientName, 'receipt.txt')
    assert.equal((input.receipt as MultipartFile).size, 4)
  })

  test('give the same body from ctx.http.body() as the input of the action', async ({ assert }) => {
    const reads: { input: unknown; body: unknown }[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'orders', action: 'create' },
      {
        isPublic: true,
        call: async (ctx, input) => {
          reads.push({ input, body: await ctx.http?.body() })
          return success()
        },
      }
    )
    const { url } = await startAdonisJsApp({ resolver })

    await fetch(`${url}/backlit/actions/orders/create`, {
      method: 'POST',
      body: new URLSearchParams([['email', 'a@example.com']]),
    })

    assert.lengthOf(reads, 1)
    assert.deepEqual(reads[0]?.body, { email: 'a@example.com' })
    assert.strictEqual(reads[0]?.body, reads[0]?.input)
  })
})

test.group('AdonisJS adapter | errors', () => {
  test('give an error response 500 and the error to onError', async ({ assert }) => {
    const reported: { error: unknown; ctx: Context }[] = []
    const failure = new Error('The database went away')
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'archive' },
      {
        isPublic: true,
        call: async () => {
          throw failure
        },
      }
    )
    const { url } = await startAdonisJsApp({
      resolver,
      adapter: {
        onError: (reportedError, ctx) => void reported.push({ error: reportedError, ctx }),
      },
    })

    const response = await fetch(`${url}/backlit/actions/invoices/archive`, { method: 'POST' })

    assert.equal(response.status, 500)
    assert.equal(response.headers.get('content-type'), 'application/vnd.backlit+json')
    assert.deepEqual(await response.json(), error(500, 'Server error'))
    assert.lengthOf(reported, 1)
    assert.strictEqual(reported[0]?.error, failure)
    assert.equal(reported[0]?.ctx.name, 'archive')
  })

  test('write the error with the logger of the request when there is no onError', async ({
    assert,
  }) => {
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'archive' },
      {
        isPublic: true,
        call: async () => {
          throw new Error('The database went away')
        },
      }
    )
    const { url, logs } = await startAdonisJsApp({ resolver })

    const response = await fetch(`${url}/backlit/actions/invoices/archive`, { method: 'POST' })

    assert.equal(response.status, 500)
    const line = logs
      .map((log) => JSON.parse(log) as Record<string, unknown>)
      .find((log) => log.msg === 'Backlit call failed')
    assert.containSubset(line, { level: 50, err: { message: 'The database went away' } })
    assert.isString(line?.request_id)
  })

  test('give the 400 of the AdonisJS body parser for a bad JSON body', async ({ assert }) => {
    const reported: unknown[] = []
    let ran = false
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'archive' },
      {
        isPublic: true,
        call: async () => {
          ran = true
          return success()
        },
      }
    )
    const { url } = await startAdonisJsApp({
      resolver,
      adapter: { onError: (reportedError) => void reported.push(reportedError) },
    })

    const response = await fetch(`${url}/backlit/actions/invoices/archive`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"ids": [1,',
    })

    assert.equal(response.status, 400)
    assert.notEqual(response.headers.get('content-type'), 'application/vnd.backlit+json')
    assert.isFalse(ran)
    assert.lengthOf(reported, 0)
  })
})

test.group('AdonisJS adapter | adonisContext', () => {
  test('give the HttpContext of a call that came through the adapter', async ({ assert }) => {
    const contexts: (HttpContext | null)[] = []
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: true,
        call: async (ctx) => {
          contexts.push(adonisContext(ctx))
          return success()
        },
      }
    )
    const { url } = await startAdonisJsApp({ resolver })

    await fetch(`${url}/backlit/views/invoices/index`)

    assert.instanceOf(contexts[0], HttpContext)
    assert.equal(contexts[0]?.request.url(), '/backlit/views/invoices/index')
  })

  test('give null for a call that did not come through the adapter', ({ assert }) => {
    const address = { kind: 'view', resource: 'invoices', name: 'index', isPublic: true } as const
    const noTransport = new CallContext({ protocol: 'backlit', ...address })
    const otherFramework = new CallContext({
      protocol: 'backlit',
      ...address,
      http: new HttpData({
        method: 'GET',
        url: new URL('https://example.com/backlit/views/invoices/index'),
        headers: new Headers(),
        ip: undefined,
        cookies: { get: () => null, set: () => undefined, delete: () => undefined },
        bodyparser: { body: async () => undefined },
        raw: { framework: 'other' },
      }),
    })

    assert.isNull(adonisContext(noTransport))
    assert.isNull(adonisContext(otherFramework))
  })
})
