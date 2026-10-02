/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { ONE_POINT_CHART_NODE, onePointChart, viewContext, zoneContext } from './helpers.ts'

import { defineApp } from '../src/app.ts'
import { embed } from '../src/builders/embed.ts'
import { callout } from '../src/builders/callout.ts'
import { section } from '../src/builders/section.ts'
import { widgets } from '../src/builders/widgets/factory.ts'
import { widget } from '../src/builders/widgets/widget.ts'
import { defineResource } from '../src/resource.ts'
import { RESOLVE, TO_RESPONSE } from '../src/symbols.ts'
import { defineFilters } from '../src/filter_bar.ts'
import { filters } from '../src/builders/filters/factory.ts'
import { RequestContext } from '../src/request_context.ts'
import {
  E_DUPLICATE_CALLBACK,
  E_DUPLICATE_ZONE,
  E_DUPLICATE_ZONE_DEFINITION,
  E_INVALID_ZONE_ID,
  E_INVALID_ZONE_NAME,
} from '../src/errors.ts'
import type { Middleware, ValidZoneResponse } from '../src/types.ts'

/** The view the zones are embedded in; each embed resolves under it. */
const request = { kind: 'view' as const, resource: 'orders', name: 'overview' }

/** The smallest widget: a title over a spark area chart with one point. */
const figure = (label: string) => widget().setTitle(label).setChart(onePointChart())

/** The node `figure()` emits. */
const figureNode = (label: string) => ({
  kind: 'widget' as const,
  title: label,
  chart: ONE_POINT_CHART_NODE,
})

test.group('Zone | definition', () => {
  test('emit a zone node with its ID, its address, and what the resolver produced', async ({
    assert,
  }) => {
    const orders = defineResource('orders', [])
    const revenue = orders.zone('revenue', ['id']).use(() => figure('Revenue'))

    const node = await revenue.resolve(zoneContext(revenue, ['42']), 'orders_revenue_42')

    assert.deepEqual(node, {
      kind: 'zone',
      id: 'orders_revenue_42',
      resource: 'orders',
      name: 'revenue',
      args: ['42'],
      slots: { content: [figureNode('Revenue')] },
    })
  })

  test('join the resource, the name, and the args into the default ID', ({ assert }) => {
    const orders = defineResource('orders', [])
    const revenue = orders.zone('revenue', ['id', 'month']).use(() => figure('Revenue'))
    const totals = orders.zone('totals').use(() => figure('Totals'))

    assert.equal(revenue.getDefaultId(['42', '2026-10']), 'orders_revenue_42_2026-10')
    assert.equal(totals.getDefaultId(), 'orders_totals')
  })

  test('refuse an arg the URL format cannot carry', ({ assert }) => {
    const orders = defineResource('orders', [])
    const revenue = orders.zone('revenue', ['email']).use(() => figure('Revenue'))

    assert.throws(
      () => revenue.getDefaultId(['ada@example.com']),
      'Invalid zone ID "orders_revenue_ada@example.com". Use letters, digits, "_" and "-" only, in the ID and in each arg.'
    )
  })

  test('refuse a zone name the URL format cannot carry', ({ assert }) => {
    const orders = defineResource('orders', [])

    assert.throws(
      () => orders.zone('queue[x]'),
      'Invalid zone name "queue[x]". Use letters, digits, "_" and "-" only.'
    )
    assert.throws(() => orders.zone('queue[x]'), E_INVALID_ZONE_NAME)
  })

  test('refuse two zones with one name on one resource', ({ assert }) => {
    const orders = defineResource('orders', [])
    orders.zone('revenue')

    assert.throws(() => orders.zone('revenue'), E_DUPLICATE_ZONE_DEFINITION)
    assert.throws(
      () => orders.zone('revenue'),
      'Duplicate zone "revenue" defined on resource "orders".'
    )
  })

  test('refuse a second resolver', ({ assert }) => {
    const revenue = defineResource('orders', []).zone('revenue')
    revenue.use(() => figure('Revenue'))

    assert.throws(() => revenue.use(() => figure('Again')), E_DUPLICATE_CALLBACK)
  })

  test('register the zone on its resource', ({ assert }) => {
    const orders = defineResource('orders', [])
    const revenue = orders.zone('revenue').use(() => figure('Revenue'))

    assert.strictEqual(orders.getZone('revenue'), revenue)
    assert.isUndefined(orders.getZone('missing'))
    assert.deepEqual(orders.zones(), [revenue])
  })

  test('accept one node or several from an async resolver', async ({ assert }) => {
    const orders = defineResource('orders', [])
    const both = orders.zone('both').use(async () => {
      await Promise.resolve()
      return [figure('A'), figure('B')]
    })

    const node = await both.resolve(zoneContext(both), 'orders_both')

    assert.deepEqual(node.slots.content, [figureNode('A'), figureNode('B')])
  })
})

test.group('Zone | embed', () => {
  test('resolve an embedded zone in place, in the same request', async ({ assert }) => {
    const orders = defineResource('orders', [])
    const revenue = orders.zone('revenue', ['id']).use(() => figure('Revenue'))

    const node = await section('Overview')
      .setContent([embed(revenue, ['42'])])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'section',
      title: 'Overview',
      slots: {
        content: [
          {
            kind: 'zone',
            id: 'orders_revenue_42',
            resource: 'orders',
            name: 'revenue',
            args: ['42'],
            slots: { content: [figureNode('Revenue')] },
          },
        ],
      },
    })
  })

  test('take a number arg as a string', async ({ assert }) => {
    const orders = defineResource('orders', [])
    const revenue = orders.zone('revenue', ['id']).use(() => figure('Revenue'))

    const node = await embed(revenue, [42])[RESOLVE](new RequestContext(request))

    assert.equal(node.id, 'orders_revenue_42')
    assert.deepEqual(node.args, ['42'])
  })

  test('replace the default ID with an explicit ID', async ({ assert }) => {
    const orders = defineResource('orders', [])
    const revenue = orders.zone('revenue', ['id']).use(() => figure('Revenue'))

    const node = await embed(revenue, ['42'])
      .setId('done_revenue')
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'zone',
      id: 'done_revenue',
      resource: 'orders',
      name: 'revenue',
      args: ['42'],
      slots: { content: [figureNode('Revenue')] },
    })
  })

  test('refuse an explicit ID the URL format cannot carry', ({ assert }) => {
    const revenue = defineResource('orders', [])
      .zone('revenue')
      .use(() => figure('Revenue'))

    assert.throws(() => embed(revenue).setId('done/revenue'), E_INVALID_ZONE_ID)
  })

  test('sit in a family-typed slot beside a bare member', async ({ assert }) => {
    const revenue = defineResource('orders', [])
      .zone('revenue')
      .use(() => figure('Revenue'))

    const node = await widgets
      .group([figure('Orders'), embed(revenue)])
      [RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'widget-group',
      slots: {
        content: [
          figureNode('Orders'),
          {
            kind: 'zone',
            id: 'orders_revenue',
            resource: 'orders',
            name: 'revenue',
            slots: { content: [figureNode('Revenue')] },
          },
        ],
      },
    })
  })

  test('resolve a zone that embeds another zone', async ({ assert }) => {
    const todos = defineResource('todos', [])
    const items = todos
      .zone('items', ['project'])
      .use((ctx) => callout(`Items of ${ctx.paramValues.project}`))
    const board = todos
      .zone('board', ['project'])
      .use((ctx) => section('Board').setContent([embed(items, [ctx.paramValues.project])]))

    const node = await embed(board, ['7'])[RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'zone',
      id: 'todos_board_7',
      resource: 'todos',
      name: 'board',
      args: ['7'],
      slots: {
        content: [
          {
            kind: 'section',
            title: 'Board',
            slots: {
              content: [
                {
                  kind: 'zone',
                  id: 'todos_items_7',
                  resource: 'todos',
                  name: 'items',
                  args: ['7'],
                  slots: { content: [{ kind: 'callout', text: 'Items of 7' }] },
                },
              ],
            },
          },
        ],
      },
    })
  })

  test('give the embedded zone its own params and the request values', async ({ assert }) => {
    const todos = defineResource('todos', [])
    const seen: RequestContext<'zone'>[] = []
    const list = todos.zone('list', ['project']).use((ctx) => {
      seen.push(ctx)
      return callout('List')
    })

    const parent = new RequestContext({ ...request, args: ['99'] }) as RequestContext<'view'> & {
      tenant?: string
    }
    parent.user = { id: 'ada' }
    parent.tenant = 'acme'

    await embed(list, ['7'])[RESOLVE](parent)

    const zoneCtx = seen[0]! as RequestContext<'zone'> & { tenant?: string }
    assert.equal(zoneCtx.kind, 'zone')
    assert.equal(zoneCtx.resource, 'todos')
    assert.equal(zoneCtx.name, 'list')
    assert.deepEqual(zoneCtx.args, ['7'])
    assert.deepEqual(zoneCtx.paramValues, { project: '7' })
    assert.deepEqual(zoneCtx.user, { id: 'ada' })
    assert.equal(zoneCtx.tenant, 'acme')
  })

  test('hand the initial data to the resolver', async ({ assert }) => {
    const todos = defineResource('todos', [])
    const received: unknown[] = []
    const list = todos.zone('list', ['project']).use((_ctx, _zone, initial?: { title: string }) => {
      received.push(initial)
      return callout(initial?.title ?? 'Loaded')
    })

    const withData = await embed(list, ['7'])
      .withInitialData({ title: 'From the host' })
      [RESOLVE](new RequestContext(request))
    const withoutData = await embed(list, ['8'])[RESOLVE](new RequestContext(request))

    assert.deepEqual(received, [{ title: 'From the host' }, undefined])
    assert.deepEqual(withData.slots.content, [{ kind: 'callout', text: 'From the host' }])
    assert.deepEqual(withoutData.slots.content, [{ kind: 'callout', text: 'Loaded' }])
  })

  test('give a control inside the zone the zone address and the zone ID', async ({ assert }) => {
    const bar = defineFilters([filters.text('search').setLabel('Search')])
    const activity = defineResource('orders', [])
      .zone('activity', ['id'], { filters: bar })
      .use((_ctx, zone) => section('Activity').setFilters(zone.state.filters))

    const node = await embed(activity, ['42'])[RESOLVE](new RequestContext(request))

    assert.deepEqual(node, {
      kind: 'zone',
      id: 'orders_activity_42',
      resource: 'orders',
      name: 'activity',
      args: ['42'],
      slots: {
        content: [
          {
            kind: 'section',
            title: 'Activity',
            slots: {
              content: [],
              filters: {
                kind: 'filters',
                address: { kind: 'zone', resource: 'orders', name: 'activity', args: ['42'] },
                zone: 'orders_activity_42',
                keyword: 'f',
                definesResult: true,
                dependsOnResult: false,
                filters: [{ kind: 'text', name: 'search', label: 'Search' }],
              },
            },
          },
        ],
      },
    })
  })

  test('parse the zone state from the namespace of its ID', async ({ assert }) => {
    const bar = defineFilters([filters.text('search')])
    const parsed: unknown[] = []
    const activity = defineResource('orders', [])
      .zone('activity', ['id'], { filters: bar })
      .use((ctx, zone) => {
        parsed.push(ctx.parse(zone).filters.values)
        return callout('Activity')
      })

    await embed(activity, ['42'])[RESOLVE](
      new RequestContext({
        ...request,
        search: { f: { search: 'root', orders_activity_42: { search: 'boots' } } },
      })
    )

    assert.deepEqual(parsed, [{ search: 'boots' }])
  })
})

test.group('Zone | duplicate ID', () => {
  test('throw for two embeds with one default ID', async ({ assert }) => {
    const revenue = defineResource('orders', [])
      .zone('revenue')
      .use(() => figure('Revenue'))
    const page = section('Overview').setContent([embed(revenue), embed(revenue)])

    await assert.rejects(
      () => page[RESOLVE](new RequestContext(request)),
      'Duplicate zone ID "orders_revenue" on one page. Give one of the zones an explicit ID with setId().'
    )
  })

  test('throw for a duplicate at any depth', async ({ assert }) => {
    const todos = defineResource('todos', [])
    const items = todos.zone('items').use(() => callout('Items'))
    const board = todos.zone('board').use(() => section('Board').setContent([embed(items)]))
    const page = section('Overview').setContent([embed(items), embed(board)])

    await assert.rejects(() => page[RESOLVE](new RequestContext(request)), E_DUPLICATE_ZONE)
  })

  test('accept the same zone with other args or an explicit ID', async ({ assert }) => {
    const revenue = defineResource('orders', [])
      .zone('revenue', ['id'])
      .use(() => figure('Revenue'))
    const page = section('Overview').setContent([
      embed(revenue, ['1']),
      embed(revenue, ['2']),
      embed(revenue, ['1']).setId('again'),
    ])

    const node = await page[RESOLVE](new RequestContext(request))

    assert.deepEqual(
      node.slots.content.map((child) => (child.kind === 'zone' ? child.id : child.kind)),
      ['orders_revenue_1', 'orders_revenue_2', 'again']
    )
  })

  test('accept the same ID on two requests', async ({ assert }) => {
    const revenue = defineResource('orders', [])
      .zone('revenue')
      .use(() => figure('Revenue'))
    const page = section('Overview').setContent([embed(revenue)])

    await page[RESOLVE](new RequestContext(request))
    const second = await page[RESOLVE](new RequestContext(request))

    assert.lengthOf(second.slots.content, 1)
  })
})

test.group('Zone | through the app', () => {
  /**
   * One app with a view that embeds two zones, a spy on which resolvers ran,
   * and the initial data each zone resolver received. `signedIn` puts a user
   * on the context before the resolvers run.
   */
  function makeApp({ signedIn = true } = {}) {
    const orders = defineResource('orders', [])
    const calls = { view: 0, revenue: 0, queue: 0 }
    const initials: unknown[] = []

    const revenue = orders
      .zone('revenue', ['id'])
      .use((ctx, _zone, initial?: { total: number }) => {
        calls.revenue += 1
        initials.push(initial)
        return callout(`Revenue of ${ctx.paramValues.id}`)
      })

    const queue = orders
      .zone('queue')
      .public()
      .use(() => {
        calls.queue += 1
        return callout('Queue')
      })

    orders
      .view('overview', ['id'])
      .public()
      .use((ctx) => {
        calls.view += 1
        return [embed(revenue, [ctx.paramValues.id]).withInitialData({ total: 10 }), embed(queue)]
      })

    const signIn: Middleware = async (ctx, next) => {
      ctx.user = {}
      return next()
    }

    const app = defineApp({
      middleware: signedIn ? [async () => ({ default: signIn })] : [],
      areas: {
        main: {
          label: 'Main',
          resources: { orders: async () => ({ default: orders }) },
          navigation: [],
        },
      },
    })

    return { app, calls, initials }
  }

  test('serve a zone request without the view resolver', async ({ assert }) => {
    const { app, calls, initials } = makeApp()

    assert.deepEqual(await app.renderZone('orders', 'revenue', ['42']), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'zone',
        id: 'orders_revenue_42',
        resource: 'orders',
        name: 'revenue',
        args: ['42'],
        slots: { content: [{ kind: 'callout', text: 'Revenue of 42' }] },
      },
    })
    assert.deepEqual(calls, { view: 0, revenue: 1, queue: 0 })
    assert.deepEqual(initials, [undefined])
  })

  test('resolve every embedded zone on a view request', async ({ assert }) => {
    const { app, calls, initials } = makeApp()

    const response = await app.renderView('orders', 'overview', ['42'])

    assert.deepEqual(response, {
      kind: 'success',
      status: 200,
      node: {
        kind: 'view',
        resource: 'orders',
        name: 'overview',
        args: ['42'],
        slots: {
          content: [
            {
              kind: 'zone',
              id: 'orders_revenue_42',
              resource: 'orders',
              name: 'revenue',
              args: ['42'],
              slots: { content: [{ kind: 'callout', text: 'Revenue of 42' }] },
            },
            {
              kind: 'zone',
              id: 'orders_queue',
              resource: 'orders',
              name: 'queue',
              slots: { content: [{ kind: 'callout', text: 'Queue' }] },
            },
          ],
        },
      },
    })
    assert.deepEqual(calls, { view: 1, revenue: 1, queue: 1 })
    assert.deepEqual(initials, [{ total: 10 }])
  })

  test('answer under the explicit ID the client sent', async ({ assert }) => {
    const { app } = makeApp()

    const response = await app.renderZone('orders', 'revenue', ['42'], 'done_revenue')

    assert.equal(response.kind, 'success')
    if (response.kind === 'success') {
      assert.equal(response.node.id, 'done_revenue')
    }
  })

  test('return E_ZONE_NOT_FOUND for a zone that does not exist', async ({ assert }) => {
    const { app } = makeApp()
    const zoneMiss = { kind: 'error', status: 404, code: 'E_ZONE_NOT_FOUND' }

    assert.deepEqual(await app.renderZone('orders', 'missing'), zoneMiss)

    // An address with the wrong arity does not exist ([[0094]]).
    assert.deepEqual(await app.renderZone('orders', 'revenue'), zoneMiss)
    assert.deepEqual(await app.renderZone('orders', 'queue', ['1']), zoneMiss)
  })

  test('apply the zone public flag to a zone request', async ({ assert }) => {
    const { app, calls } = makeApp({ signedIn: false })

    assert.deepEqual(await app.renderZone('orders', 'revenue', ['42']), {
      kind: 'error',
      status: 401,
      code: 'E_UNAUTHENTICATED',
    })
    const queue = await app.renderZone('orders', 'queue')

    assert.equal(queue.kind, 'success')
    assert.deepEqual(calls, { view: 0, revenue: 0, queue: 1 })
  })

  test('not check the public flag of an embedded zone', async ({ assert }) => {
    // The view is public and the revenue zone is not. An embedded zone runs
    // inside the request that embeds it ([[0208]]).
    const { app, calls } = makeApp({ signedIn: false })

    const overview = await app.renderView('orders', 'overview', ['42'])

    assert.equal(overview.kind, 'success')
    assert.deepEqual(calls, { view: 1, revenue: 1, queue: 1 })
  })

  test('emit a response assignable to the contract type', async ({ expectTypeOf }) => {
    const { app } = makeApp()

    expectTypeOf(await app.renderZone('orders', 'queue')).toEqualTypeOf<ValidZoneResponse>()
  })
})

test.group('Zone | refresh', () => {
  test('refresh a zone by its default ID or by an explicit ID', ({ assert }) => {
    const orders = defineResource('orders', [])
    const revenue = orders.zone('revenue', ['id']).use(() => figure('Revenue'))
    const totals = orders.zone('totals').use(() => figure('Totals'))
    const ctx = viewContext({ resource: 'orders', name: 'overview', params: [] })

    assert.deepEqual(ctx.refreshZone(revenue, [42])[TO_RESPONSE](), {
      kind: 'refresh',
      status: 200,
      zones: ['orders_revenue_42'],
    })
    assert.deepEqual(ctx.refreshZone(totals)[TO_RESPONSE](), {
      kind: 'refresh',
      status: 200,
      zones: ['orders_totals'],
    })
    assert.deepEqual(ctx.refreshZone('done_revenue')[TO_RESPONSE](), {
      kind: 'refresh',
      status: 200,
      zones: ['done_revenue'],
    })
  })

  test('refuse an explicit ID the URL format cannot carry', ({ assert }) => {
    const ctx = viewContext({ resource: 'orders', name: 'overview', params: [] })

    assert.throws(() => ctx.refreshZone('done/revenue'), E_INVALID_ZONE_ID)
  })
})
