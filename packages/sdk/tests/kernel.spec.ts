/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { onePointChart, stubSchema } from './helpers.ts'

import { defineApp } from '../src/app.ts'
import { zone } from '../src/builders/zone.ts'
import { table } from '../src/builders/table.ts'
import { widget } from '../src/builders/widgets/widget.ts'
import { fields } from '../src/builders/fields/main.ts'
import { defineResource } from '../src/resource.ts'
import { HttpRequest } from '../src/http_request.ts'
import type { RequestContext } from '../src/request_context.ts'
import type { Middleware, MiddlewareLoader } from '../src/types.ts'

/**
 * One app with every producer kind registered, and a spy on the contexts the
 * list resolver received — the way a spec observes whether and with what a
 * resolver ran.
 */
function makeApp(middleware: MiddlewareLoader[] = []) {
  const customers = defineResource('customers', [fields.text('id'), fields.text('name')])
  const contexts: RequestContext<'view' | 'zone'>[] = []

  customers.view('list').use((ctx) => {
    contexts.push(ctx)
    return table([{ id: '1' }])
      .setFields([fields.text('id')])
      .onDefect(() => {})
  })

  customers.view('detail', ['id']).use(() => table([]).setFields([fields.text('id')]))

  customers
    .view('overview')
    .use(() => [zone('stats', () => widget().setTitle('Revenue').setChart(onePointChart()))])

  customers
    .action('create', stubSchema<{ name: string }>())
    .use((ctx) => ctx.notify(`Created ${ctx.data.name}.`))

  customers
    .lookup('picker')
    .use((_, lookup) =>
      lookup.setFields(customers.pick('id', 'name')).withData([{ id: '1', name: 'Ada' }])
    )

  customers
    .lookup('byCountry', { params: ['country'] })
    .use((ctx, lookup) =>
      lookup
        .setFields(customers.pick('id', 'name'))
        .withData([{ id: ctx.paramValues.country, name: ctx.searchQuery }])
    )

  const app = defineApp({
    middleware,
    areas: {
      main: {
        label: 'Main',
        resources: { customers: async () => ({ default: customers }) },
        navigation: [],
      },
    },
  })

  return { app, contexts }
}

/** Wraps one middleware as the lazy import the app registers ([[0109]]). */
function load(middleware: Middleware): MiddlewareLoader {
  return async () => ({ default: middleware })
}

test.group('Kernel | address', () => {
  test('return one not-found code per address segment that can miss', async ({ assert }) => {
    const { app } = makeApp()

    const resourceMiss = { kind: 'error', status: 404, code: 'E_RESOURCE_NOT_FOUND' }
    const viewMiss = { kind: 'error', status: 404, code: 'E_VIEW_NOT_FOUND' }
    const actionMiss = { kind: 'error', status: 404, code: 'E_ACTION_NOT_FOUND' }

    assert.deepEqual(await app.renderView('ghosts', 'list'), resourceMiss)
    assert.deepEqual(await app.renderView('customers', 'missing'), viewMiss)

    // An address with the wrong arity does not exist ([[0094]]): an args tail
    // on a view without params, and a bare address on a view that declares one.
    assert.deepEqual(await app.renderView('customers', 'list', ['7']), viewMiss)
    assert.deepEqual(await app.renderView('customers', 'detail'), viewMiss)

    assert.deepEqual(await app.handleAction('ghosts', 'create', {}), resourceMiss)
    assert.deepEqual(await app.handleAction('customers', 'missing', {}), actionMiss)
    assert.deepEqual(await app.handleAction('customers', 'create', {}, ['7']), actionMiss)

    const lookupMiss = { kind: 'error', status: 404, code: 'E_LOOKUP_NOT_FOUND' }

    assert.deepEqual(await app.handleLookup('customers', 'missing', ''), lookupMiss)

    // The same arity rule as a view ([[0154]]): an args tail on a lookup
    // without params, and a bare address on a lookup that declares one.
    assert.deepEqual(await app.handleLookup('customers', 'picker', '', ['CA']), lookupMiss)
    assert.deepEqual(await app.handleLookup('customers', 'byCountry', ''), lookupMiss)

    assert.deepEqual(await app.handleLookup('customers', 'byCountry', 'ada', ['CA']), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'lookup',
        fields: [
          { kind: 'text', name: 'id', label: '' },
          { kind: 'text', name: 'name', label: '' },
        ],
        data: [{ id: 'CA', name: 'ada' }],
      },
    })

    assert.deepEqual(await app.renderZone('customers', 'overview', 'missing'), {
      kind: 'error',
      status: 404,
      code: 'E_ZONE_NOT_FOUND',
    })
  })

  test('serve every producer kind through the app methods', async ({ assert }) => {
    const { app } = makeApp()

    const view = await app.renderView('customers', 'list')
    assert.equal(view.kind, 'success')
    if (view.kind === 'success') {
      assert.equal(view.node.name, 'list')
    }

    const partial = await app.renderZone('customers', 'overview', 'stats')
    assert.equal(partial.kind, 'success')
    if (partial.kind === 'success') {
      assert.equal(partial.node.name, 'stats')
    }

    assert.deepEqual(await app.handleAction('customers', 'create', { name: 'Ada' }), {
      kind: 'success',
      status: 200,
      notifications: [{ text: 'Created Ada.' }],
    })

    assert.deepEqual(await app.handleLookup('customers', 'picker', 'ada'), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'lookup',
        fields: [
          { kind: 'text', name: 'id', label: '' },
          { kind: 'text', name: 'name', label: '' },
        ],
        data: [{ id: '1', name: 'Ada' }],
      },
    })
  })
})

test.group('Kernel | middleware', () => {
  test('run middleware in registration order and load each module once', async ({ assert }) => {
    const order: string[] = []
    let loads = 0

    const first: Middleware = async (_, __, next) => {
      order.push('first')
      return next()
    }
    const second: Middleware = async (_, __, next) => {
      order.push('second')
      return next()
    }

    const { app } = makeApp([
      async () => {
        loads += 1
        return { default: first }
      },
      load(second),
    ])

    await app.renderView('customers', 'list')
    await app.renderView('customers', 'list')

    assert.deepEqual(order, ['first', 'second', 'first', 'second'])
    assert.equal(loads, 1)
  })

  test('a context value a middleware set reaches the resolver', async ({ assert }) => {
    const tenant: Middleware = async (ctx, _, next) => {
      Object.assign(ctx, { tenant: 'acme' })
      return next()
    }

    const { app, contexts } = makeApp([load(tenant)])
    await app.renderView('customers', 'list')

    assert.equal((contexts[0] as { tenant?: string }).tenant, 'acme')
  })

  test('a rejection short-circuits, whether the address exists or not', async ({ assert }) => {
    const gate: Middleware = (ctx) => ctx.error(401, 'E_UNAUTHENTICATED')
    const { app, contexts } = makeApp([load(gate)])

    const rejection = { kind: 'error', status: 401, code: 'E_UNAUTHENTICATED' }

    // The registered address and the missing one reject the same way, so a
    // caller cannot read which addresses exist ([[0109]]).
    assert.deepEqual(await app.renderView('customers', 'list'), rejection)
    assert.deepEqual(await app.renderView('ghosts', 'missing'), rejection)
    assert.lengthOf(contexts, 0)
  })

  test('a redirect reaches every producer, the lookup included', async ({ assert }) => {
    const login: Middleware = (ctx) => ctx.redirectTo({ resource: 'customers', view: 'list' })
    const { app } = makeApp([load(login)])

    const redirect = {
      kind: 'redirect',
      status: 302,
      target: { kind: 'view', resource: 'customers', view: 'list' },
    }

    assert.deepEqual(await app.renderView('customers', 'detail', ['42']), redirect)
    assert.deepEqual(await app.renderZone('customers', 'overview', 'stats'), redirect)
    assert.deepEqual(await app.handleLookup('customers', 'picker', ''), redirect)
  })

  test('a middleware that awaits next without returning drops nothing', async ({ assert }) => {
    const timing: Middleware = async (_, __, next) => {
      await next()
    }

    const { app } = makeApp([load(timing)])
    const response = await app.renderView('customers', 'list')

    assert.equal(response.kind, 'success')
  })

  test('a middleware that stops the chain without a response throws', async ({ assert }) => {
    const stopper: Middleware = () => {}
    const { app } = makeApp([load(stopper)])

    await assert.rejects(
      () => app.renderView('customers', 'list'),
      'Middleware ended the request "customers/list" without a response.'
    )
  })

  test('the payload sits on the context before middleware run, validated for the handler', async ({
    assert,
  }) => {
    const seen: unknown[] = []
    const reader: Middleware = async (ctx, _, next) => {
      seen.push(ctx.data)
      return next()
    }

    const customers = defineResource('customers', [])
    customers
      .action(
        'create',
        stubSchema<{ name: string }>((value) => ({
          value: { name: String((value as { name: unknown }).name).toUpperCase() },
        }))
      )
      .use((ctx) => {
        seen.push(ctx.data)
      })

    const app = defineApp({
      middleware: [load(reader)],
      areas: {
        main: {
          label: 'Main',
          resources: { customers: async () => ({ default: customers }) },
          navigation: [],
        },
      },
    })

    await app.handleAction('customers', 'create', { name: 'ada' })

    // The middleware read the parsed body; the handler read what the schema
    // made of it ([[0109]]).
    assert.deepEqual(seen, [{ name: 'ada' }, { name: 'ADA' }])
  })

  test('the transport request reaches middleware', async ({ assert }) => {
    const seen: string[] = []
    const tenant: Middleware = async (_, request, next) => {
      seen.push(request?.headers()['x-tenant'] ?? 'none')
      return next()
    }

    const { app } = makeApp([load(tenant)])
    const request = new HttpRequest({
      query: () => ({}),
      headers: () => ({ 'x-tenant': 'acme' }),
      cookies: () => ({}),
      json: async () => ({}),
      formdata: async () => new FormData(),
    })

    await app.renderView('customers', 'list', [], { request })
    await app.renderView('customers', 'list')

    assert.deepEqual(seen, ['acme', 'none'])
  })
})
