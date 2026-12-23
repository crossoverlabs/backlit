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

import { successResponse } from '../fixtures/responses.ts'
import { startAdonisJsApp } from '../helpers/adonisjs.ts'
import { ContextFactory, HttpDataFactory, InMemoryResolver } from '../../src/factories/main.ts'
import {
  App,
  Context,
  defineApp,
  defineResource,
  isStream,
  type Middleware,
} from '../../src/main.ts'
import { adonisContext } from '../../src/adonisjs/main.ts'
import packageJson from '../../package.json' with { type: 'json' }

test.group('AdonisJS adapter | routes', () => {
  test('render a view at GET /backlit/views/:resource/:view', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'application/vnd.backlit+json')
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
    })
  })

  test('invoke an action at POST /backlit/actions/:resource/:action', async ({ assert }) => {
    const inputs: unknown[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'archive' },
      {
        isPublic: true,
        execute: async (_ctx, input) => {
          inputs.push(input)
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

    const response = await fetch(`${url}/backlit/actions/invoices/archive`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ids: [1, 2] }),
    })

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
    })
    assert.deepEqual(inputs, [{ ids: [1, 2] }])
  })

  test('register routes under the configured prefix', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
    )
    const { url } = await startAdonisJsApp(new App(resolver), { prefix: '/admin' })

    const prefixed = await fetch(`${url}/admin/views/invoices/index`)
    const unprefixed = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(prefixed.status, 200)
    assert.deepEqual(await prefixed.json(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
    })
    assert.equal(unprefixed.status, 404)
    assert.notEqual(unprefixed.headers.get('content-type'), 'application/vnd.backlit+json')
  })

  test('serve the manifest at GET /backlit/manifest', async ({ assert }) => {
    const home = { resource: 'invoices', view: 'index' }
    const manifest = {
      backlit: packageJson.version,
      title: 'Acme admin',
      home,
      navigation: [{ label: 'Invoices', to: home }],
    }
    const { url } = await startAdonisJsApp(new App(new InMemoryResolver(), { manifest }))

    const response = await fetch(`${url}/backlit/manifest`)

    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'application/vnd.backlit+json')
    assert.deepEqual(await response.json(), manifest)
  })

  test('skip middleware for manifest requests', async ({ assert }) => {
    const stack: string[] = []
    const toLogin: Middleware = async () => {
      stack.push('toLogin')
      return {
        backlit: packageJson.version,
        type: 'redirect',
        status: 200,
        to: { resource: 'auth', view: 'login' },
      }
    }
    const home = { resource: 'invoices', view: 'index' }
    const manifest = { backlit: packageJson.version, title: 'Acme admin', home, navigation: [] }
    const { url } = await startAdonisJsApp(new App(new InMemoryResolver(), { manifest }), {
      middleware: [toLogin],
    })

    const response = await fetch(`${url}/backlit/manifest`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), manifest)
    assert.deepEqual(stack, [])
  })

  test('return 404 when the app has no manifest', async ({ assert }) => {
    const { url } = await startAdonisJsApp(new App(new InMemoryResolver()))

    const response = await fetch(`${url}/backlit/manifest`)

    assert.equal(response.status, 404)
    assert.equal(response.headers.get('content-type'), 'application/vnd.backlit+json')
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'No manifest',
    })
  })

  test('render a zone at GET /backlit/zones/:resource/:zone', async ({ assert }) => {
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', name: 'totals' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

    const response = await fetch(`${url}/backlit/zones/invoices/totals`)

    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'application/vnd.backlit+json')
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
    })
  })

  test('parse the x-backlit-zone header onto ctx.sourceZone for actions', async ({ assert }) => {
    const sourceZones: unknown[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'recalculate' },
      {
        isPublic: true,
        execute: async (ctx) => {
          sourceZones.push(ctx.sourceZone)
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

    await fetch(`${url}/backlit/actions/invoices/recalculate`, {
      method: 'POST',
      headers: { 'x-backlit-zone': 'invoices/payments/7' },
    })

    assert.deepEqual(sourceZones, [{ resource: 'invoices', zone: 'payments', args: ['7'] }])
  })

  test('pass route arguments and the request body to the action', async ({ assert }) => {
    const calls: { args: string[]; input: unknown }[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'approve' },
      {
        isPublic: true,
        execute: async (ctx, input) => {
          calls.push({ args: ctx.args, input })
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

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
  const routes = [
    { kind: 'view' as const, segment: 'views', init: {} },
    { kind: 'zone' as const, segment: 'zones', init: {} },
    { kind: 'action' as const, segment: 'actions', init: { method: 'POST' } },
  ]

  test('match a parameterless {kind} when the path has no arguments')
    .with(routes)
    .run(async ({ assert }, { segment, init }) => {
      const handlerCalls: { args: string[]; params: Record<string, string | undefined> }[] = []
      const invoices = defineResource('invoices')
      const onContent = (ctx: { args: string[]; params: Record<string, string | undefined> }) => {
        handlerCalls.push({ args: ctx.args, params: { ...ctx.params } })
        return []
      }
      const onAction = (ctx: { args: string[]; params: Record<string, string | undefined> }) => {
        handlerCalls.push({ args: ctx.args, params: { ...ctx.params } })
      }
      invoices.view('show').public().use(onContent)
      invoices.zone('show').public().use(onContent)
      invoices.action('show').public().use(onAction)
      const app = defineApp({
        title: 'Test',
        resources: { invoices: async () => ({ default: invoices }) },
        home: { resource: 'invoices', view: 'show' },
        navigation: [],
      })
      const { url } = await startAdonisJsApp(app)

      const response = await fetch(`${url}/backlit/${segment}/invoices/show`, init)

      assert.equal(response.status, 200)
      assert.deepEqual(handlerCalls, [{ args: [], params: {} }])
    })

  test('pass path segments to the {kind} in order')
    .with(routes)
    .run(async ({ assert }, { segment, init }) => {
      const handlerCalls: { args: string[]; params: Record<string, string | undefined> }[] = []
      const invoices = defineResource('invoices')
      const onContent = (ctx: { args: string[]; params: Record<string, string | undefined> }) => {
        handlerCalls.push({ args: ctx.args, params: { ...ctx.params } })
        return []
      }
      const onAction = (ctx: { args: string[]; params: Record<string, string | undefined> }) => {
        handlerCalls.push({ args: ctx.args, params: { ...ctx.params } })
      }
      invoices.view('show', ['id', 'line']).public().use(onContent)
      invoices.zone('show', ['id', 'line']).public().use(onContent)
      invoices.action('show', ['id', 'line']).public().use(onAction)
      const app = defineApp({
        title: 'Test',
        resources: { invoices: async () => ({ default: invoices }) },
        home: { resource: 'invoices', view: 'show' },
        navigation: [],
      })
      const { url } = await startAdonisJsApp(app)

      const response = await fetch(`${url}/backlit/${segment}/invoices/show/42/7`, init)

      assert.equal(response.status, 200)
      assert.deepEqual(handlerCalls, [{ args: ['42', '7'], params: { id: '42', line: '7' } }])
    })

  test('preserve an encoded slash within a single {kind} argument')
    .with(routes)
    .run(async ({ assert }, { segment, init }) => {
      const handlerArgs: string[][] = []
      const invoices = defineResource('invoices')
      const onContent = (ctx: { args: string[] }) => {
        handlerArgs.push(ctx.args)
        return []
      }
      const onAction = (ctx: { args: string[] }) => {
        handlerArgs.push(ctx.args)
      }
      invoices.view('show', ['path']).public().use(onContent)
      invoices.zone('show', ['path']).public().use(onContent)
      invoices.action('show', ['path']).public().use(onAction)
      const app = defineApp({
        title: 'Test',
        resources: { invoices: async () => ({ default: invoices }) },
        home: { resource: 'invoices', view: 'show' },
        navigation: [],
      })
      const { url } = await startAdonisJsApp(app)

      const response = await fetch(
        `${url}/backlit/${segment}/invoices/show/${encodeURIComponent('reports/2026')}`,
        init
      )

      assert.equal(response.status, 200)
      assert.deepEqual(handlerArgs, [['reports/2026']])
    })

  test('return 404 for {count} arguments when the {kind} expects one')
    .with([
      ...routes.map((route) => ({ ...route, count: 'no', args: '' })),
      ...routes.map((route) => ({ ...route, count: 'two', args: '/42/7' })),
    ])
    .run(async ({ assert }, { kind, segment, init, args }) => {
      let hasHandlerRun = false
      const invoices = defineResource('invoices')
      const onContent = () => {
        hasHandlerRun = true
        return []
      }
      const onAction = () => {
        hasHandlerRun = true
      }
      invoices.view('show', ['id']).public().use(onContent)
      invoices.zone('show', ['id']).public().use(onContent)
      invoices.action('show', ['id']).public().use(onAction)
      const app = defineApp({
        title: 'Test',
        resources: { invoices: async () => ({ default: invoices }) },
        home: { resource: 'invoices', view: 'show' },
        navigation: [],
      })
      const { url } = await startAdonisJsApp(app)

      const response = await fetch(`${url}/backlit/${segment}/invoices/show${args}`, init)

      assert.equal(response.status, 404)
      assert.deepEqual(await response.json(), {
        backlit: packageJson.version,
        type: 'error',
        status: 404,
        message: `Unknown ${kind} "invoices.show"`,
      })
      assert.isFalse(hasHandlerRun)
    })
})

test.group('AdonisJS adapter | prefix', () => {
  test('add a missing leading slash to the route prefix', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
    )
    const { url } = await startAdonisJsApp(new App(resolver), { prefix: 'backlit/' })

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
    })
  })

  test('remove all trailing slashes from the route prefix', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
    )
    const { url } = await startAdonisJsApp(new App(resolver), { prefix: '/backlit//' })

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
    })
  })

  test('mount routes at the root when prefix is "{$self}"')
    .with(['', '/', '///'])
    .run(async ({ assert }, prefix) => {
      const resolver = new InMemoryResolver().addView(
        { resource: 'invoices', name: 'index' },
        { isPublic: true, execute: async () => ({ ...successResponse }) }
      )
      const { url } = await startAdonisJsApp(new App(resolver), { prefix })

      const response = await fetch(`${url}/views/invoices/index`)

      assert.equal(response.status, 200)
      assert.deepEqual(await response.json(), {
        backlit: packageJson.version,
        type: 'success',
        status: 200,
      })
    })
})

test.group('AdonisJS adapter | responses', () => {
  test('stream one SSE event per response', async ({ assert }) => {
    const resolver = new InMemoryResolver().addAction(
      { resource: 'orders', name: 'import' },
      {
        isPublic: true,
        async *execute() {
          yield { ...successResponse }
          yield { ...successResponse }
          yield {
            backlit: packageJson.version,
            type: 'redirect',
            status: 200,
            to: { resource: 'orders', view: 'index' },
          }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

    const response = await fetch(`${url}/backlit/actions/orders/import`, { method: 'POST' })

    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'text/event-stream')
    assert.equal(response.headers.get('cache-control'), 'no-cache')
    assert.equal(
      await response.text(),
      [
        { backlit: packageJson.version, type: 'success', status: 200 },
        { backlit: packageJson.version, type: 'success', status: 200 },
        {
          backlit: packageJson.version,
          type: 'redirect',
          status: 200,
          to: { resource: 'orders', view: 'index' },
        },
      ]
        .map((item) => `data: ${JSON.stringify(item)}\n\n`)
        .join('')
    )
  })

  test('stop streaming the action at the next event after the client disconnects', async ({
    assert,
  }) => {
    const stopped = Promise.withResolvers<void>()
    async function* progress() {
      try {
        while (true) {
          /**
           * Yield between events so Node.js can detect a disconnected client.
           */
          await setImmediate()
          yield { ...successResponse }
        }
      } finally {
        stopped.resolve()
      }
    }
    const resolver = new InMemoryResolver().addAction(
      { resource: 'orders', name: 'import' },
      { isPublic: true, execute: () => progress() }
    )
    const { url } = await startAdonisJsApp(new App(resolver))
    const controller = new AbortController()

    const response = await fetch(`${url}/backlit/actions/orders/import`, {
      method: 'POST',
      signal: controller.signal,
    })
    if (response.body === null) {
      return assert.fail('Expected an event stream')
    }
    const first = await response.body.getReader().read()
    controller.abort()
    await stopped.promise

    assert.equal(
      new TextDecoder().decode(first.value).split('\n\n')[0],
      `data: ${JSON.stringify({ backlit: packageJson.version, type: 'success', status: 200 })}`
    )
  })

  test('redirect a guest from middleware', async ({ assert }) => {
    const guestsToLogin: Middleware = async (_ctx, next) => {
      const result = await next()
      const isUnauthorized = !isStream(result) && result.type === 'error' && result.status === 401

      /** Redirect unauthorized requests to login. */
      if (isUnauthorized) {
        return {
          backlit: packageJson.version,
          type: 'redirect',
          status: 200,
          to: { resource: 'auth', view: 'login' },
        }
      }
      return result
    }
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      { isPublic: false, execute: async () => ({ ...successResponse }) }
    )
    const { url } = await startAdonisJsApp(new App(resolver), { middleware: [guestsToLogin] })

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'redirect',
      status: 200,
      to: { resource: 'auth', view: 'login' },
    })
  })
})

test.group('AdonisJS adapter | ctx.http', () => {
  test('copy the request method, URL, headers and IP address from AdonisJS', async ({ assert }) => {
    const handlerContexts: Context[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async (ctx) => {
          handlerContexts.push(ctx)
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

    await fetch(`${url}/backlit/views/invoices/index?page=2`, { headers: { 'X-Request-Id': 'r1' } })

    const http = handlerContexts[0]?.http
    assert.equal(http?.method, 'GET')
    assert.equal(http?.url.href, `${url}/backlit/views/invoices/index?page=2`)
    assert.equal(http?.headers.get('x-request-id'), 'r1')
    assert.equal(http?.ip, '127.0.0.1')
  })

  test('set a signed cookie from an action using AdonisJS defaults', async ({ assert }) => {
    const resolver = new InMemoryResolver().addAction(
      { resource: 'auth', name: 'login' },
      {
        isPublic: true,
        execute: async (ctx) => {
          ctx.http?.cookies.set('session', 'user-1', { path: '/' })
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

    const response = await fetch(`${url}/backlit/actions/auth/login`, { method: 'POST' })

    const cookie = response.headers.getSetCookie().find((header) => header.startsWith('session='))
    assert.isDefined(cookie)
    assert.notMatch(cookie ?? '', /^session=user-1;/)
    assert.include(cookie ?? '', 'Max-Age=7200')
    assert.include(cookie ?? '', 'Path=/')
    assert.include(cookie ?? '', 'SameSite=Lax')
  })

  test('read a cookie that AdonisJS signed', async ({ assert }) => {
    const sessions: (string | null | undefined)[] = []
    const resolver = new InMemoryResolver()
      .addAction(
        { resource: 'auth', name: 'login' },
        {
          isPublic: true,
          execute: async (ctx) => {
            ctx.http?.cookies.set('session', 'user-1')
            return { ...successResponse }
          },
        }
      )
      .addView(
        { resource: 'invoices', name: 'index' },
        {
          isPublic: true,
          execute: async (ctx) => {
            sessions.push(ctx.http?.cookies.get('session'))
            return { ...successResponse }
          },
        }
      )
    const { url } = await startAdonisJsApp(new App(resolver))

    const login = await fetch(`${url}/backlit/actions/auth/login`, { method: 'POST' })
    const cookie = login.headers.getSetCookie().find((header) => header.startsWith('session='))
    const signed = cookie?.split(';')[0] ?? ''
    await fetch(`${url}/backlit/views/invoices/index`, { headers: { cookie: signed } })

    assert.deepEqual(sessions, ['user-1'])
  })

  test('ignore an unsigned cookie', async ({ assert }) => {
    const sessions: (string | null | undefined)[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async (ctx) => {
          sessions.push(ctx.http?.cookies.get('session'))
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

    await fetch(`${url}/backlit/views/invoices/index`, { headers: { cookie: 'session=user-1' } })

    assert.deepEqual(sessions, [null])
  })

  test('delete a cookie through AdonisJS', async ({ assert }) => {
    const resolver = new InMemoryResolver().addAction(
      { resource: 'auth', name: 'logout' },
      {
        isPublic: true,
        execute: async (ctx) => {
          ctx.http?.cookies.delete('session', { path: '/' })
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

    const response = await fetch(`${url}/backlit/actions/auth/logout`, { method: 'POST' })

    const cookie = response.headers.getSetCookie().find((header) => header.startsWith('session='))
    assert.match(cookie ?? '', /^session=;/)
    assert.include(cookie ?? '', 'Expires=Thu, 01 Jan 1970')
  })
})

test.group('AdonisJS adapter | body', () => {
  test('pass the JSON body parsed by AdonisJS to the action', async ({ assert }) => {
    const inputs: unknown[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'orders', name: 'create' },
      {
        isPublic: true,
        execute: async (_ctx, input) => {
          inputs.push(input)
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

    await fetch(`${url}/backlit/actions/orders/create`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'a@example.com', customer: { name: 'Ada' }, tags: ['new'] }),
    })

    assert.deepEqual(inputs, [{ email: 'a@example.com', customer: { name: 'Ada' }, tags: ['new'] }])
  })

  test('pass nested form fields as objects and repeated fields as arrays', async ({ assert }) => {
    const inputs: unknown[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'orders', name: 'create' },
      {
        isPublic: true,
        execute: async (_ctx, input) => {
          inputs.push(input)
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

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

  test('pass multipart fields and a MultipartFile to the action', async ({ assert }) => {
    const inputs: unknown[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'orders', name: 'create' },
      {
        isPublic: true,
        execute: async (_ctx, input) => {
          inputs.push(input)
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))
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

  test('return the action input from ctx.http.body()', async ({ assert }) => {
    const handlerReads: { input: unknown; body: unknown }[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'orders', name: 'create' },
      {
        isPublic: true,
        execute: async (ctx, input) => {
          handlerReads.push({ input, body: await ctx.http?.body() })
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

    await fetch(`${url}/backlit/actions/orders/create`, {
      method: 'POST',
      body: new URLSearchParams([['email', 'a@example.com']]),
    })

    assert.lengthOf(handlerReads, 1)
    assert.deepEqual(handlerReads[0]?.body, { email: 'a@example.com' })
    assert.strictEqual(handlerReads[0]?.body, handlerReads[0]?.input)
  })
})

test.group('AdonisJS adapter | errors', () => {
  test('report the error to onError and return 500', async ({ assert }) => {
    const reported: { error: unknown; ctx: Context }[] = []
    const failure = new Error('The database went away')
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'archive' },
      {
        isPublic: true,
        execute: async () => {
          throw failure
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver), {
      onError: (reportedError, ctx) => void reported.push({ error: reportedError, ctx }),
    })

    const response = await fetch(`${url}/backlit/actions/invoices/archive`, { method: 'POST' })

    assert.equal(response.status, 500)
    assert.equal(response.headers.get('content-type'), 'application/vnd.backlit+json')
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'error',
      status: 500,
      message: 'Server error',
    })
    assert.lengthOf(reported, 1)
    assert.strictEqual(reported[0]?.error, failure)
    assert.equal(reported[0]?.ctx.name, 'archive')
  })

  test('log errors with the request logger when onError is absent', async ({ assert }) => {
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'archive' },
      {
        isPublic: true,
        execute: async () => {
          throw new Error('The database went away')
        },
      }
    )
    const { url, logs } = await startAdonisJsApp(new App(resolver))

    const response = await fetch(`${url}/backlit/actions/invoices/archive`, { method: 'POST' })

    assert.equal(response.status, 500)
    const line = logs
      .map((log) => JSON.parse(log) as Record<string, unknown>)
      .find((log) => log.msg === 'Backlit request failed')
    assert.containSubset(line, { level: 50, err: { message: 'The database went away' } })
    assert.isString(line?.request_id)
  })

  test('preserve the 400 response from AdonisJS for invalid JSON', async ({ assert }) => {
    const reported: unknown[] = []
    let hasHandlerRun = false
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'archive' },
      {
        isPublic: true,
        execute: async () => {
          hasHandlerRun = true
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver), {
      onError: (reportedError) => void reported.push(reportedError),
    })

    const response = await fetch(`${url}/backlit/actions/invoices/archive`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"ids": [1,',
    })

    assert.equal(response.status, 400)
    assert.notEqual(response.headers.get('content-type'), 'application/vnd.backlit+json')
    assert.isFalse(hasHandlerRun)
    assert.lengthOf(reported, 0)
  })
})

test.group('AdonisJS adapter | adonisContext', () => {
  test('return the AdonisJS HttpContext for adapter calls', async ({ assert }) => {
    const contexts: (HttpContext | null)[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async (ctx) => {
          contexts.push(adonisContext(ctx))
          return { ...successResponse }
        },
      }
    )
    const { url } = await startAdonisJsApp(new App(resolver))

    await fetch(`${url}/backlit/views/invoices/index`)

    assert.instanceOf(contexts[0], HttpContext)
    assert.equal(contexts[0]?.request.url(), '/backlit/views/invoices/index')
  })

  test('return null for calls outside the adapter', ({ assert }) => {
    const address = { kind: 'view', resource: 'invoices', name: 'index', isPublic: true } as const
    const withoutHttp = new Context(address)
    const otherFramework = new ContextFactory()
      .merge({
        ...address,
        http: new HttpDataFactory().merge({ raw: { framework: 'other' } }).create(),
      })
      .create()

    assert.isNull(adonisContext(withoutHttp))
    assert.isNull(adonisContext(otherFramework))
  })
})
