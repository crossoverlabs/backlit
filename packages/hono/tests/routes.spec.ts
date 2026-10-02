/*
 * @backlit/hono
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { Hono } from 'hono'
import { test } from '@japa/runner'

import { defineApp, defineResource } from '@backlit/sdk'

import { makeApp, stubSchema } from './helpers.ts'
import { backlitRoutes } from '../src/routes.ts'

/**
 * One JSON POST against the routes, the way a client submits an action. A
 * `cookie` is sent as the request's `Cookie` header.
 */
function post(routes: Hono, path: string, body: string, cookie?: string) {
  return routes.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
    body,
  })
}

/**
 * An app with one action that uses the cookie jar ([[0203]]). The action
 * reads the `session` cookie into its notification. It then writes the
 * `value` from the payload to the cookie, or deletes the cookie when the
 * payload has no `value`. The action is public, so it needs no user
 * ([[0205]]).
 */
function makeCookieApp() {
  const session = defineResource('session', [])

  session
    .action('touch', stubSchema<{ value?: string }>())
    .public()
    .use(async (ctx) => {
      if (!ctx.http) {
        throw new Error('The cookie action needs an HTTP request')
      }

      const current = await ctx.http.cookies.get('session')
      if (ctx.data.value === undefined) {
        ctx.http.cookies.delete('session', { path: '/' })
      } else {
        await ctx.http.cookies.set('session', ctx.data.value, { path: '/', httpOnly: true })
      }

      return ctx.notify(current ?? 'none')
    })

  return defineApp({
    areas: {
      main: {
        label: 'Main',
        resources: { session: async () => ({ default: session }) },
        navigation: [],
      },
    },
  })
}

/** Reads the text of the one notification an action response holds. */
async function notificationOf(response: Response) {
  const body = (await response.json()) as { notifications: { text: string }[] }
  return body.notifications[0]!.text
}

test.group('backlitRoutes', () => {
  test('serve the manifest as a bare payload', async ({ assert }) => {
    const routes = backlitRoutes(makeApp())
    const response = await routes.request('/manifest')

    assert.equal(response.status, 200)
    const manifest = (await response.json()) as { areas: Record<string, unknown> }
    assert.properties(manifest, ['preferences', 'areas', 'extensions'])
    assert.properties(manifest.areas, ['main'])
  })

  test('serve a view with its status, and decode the args tail', async ({ assert }) => {
    const routes = backlitRoutes(makeApp())

    const list = await routes.request('/customers/list')
    assert.equal(list.status, 200)
    const listBody = (await list.json()) as { kind: string; node: { title: string } }
    assert.equal(listBody.kind, 'success')
    assert.equal(listBody.node.title, 'Customers')

    // The detail view echoes its param as the title, so the decoded segment
    // reads back ([[0094]], [[0098]]).
    const detail = await routes.request('/customers/detail/a%2Fb')
    const detailBody = (await detail.json()) as { node: { title: string } }
    assert.equal(detailBody.node.title, 'a/b')
  })

  test('serve a zone at its own address', async ({ assert }) => {
    const routes = backlitRoutes(makeApp())

    const response = await routes.request('/customers/zones/stats')

    assert.equal(response.status, 200)
    const body = (await response.json()) as {
      kind: string
      node: { kind: string; id: string; resource: string; name: string }
    }
    assert.equal(body.kind, 'success')
    assert.deepEqual(
      {
        kind: body.node.kind,
        id: body.node.id,
        resource: body.node.resource,
        name: body.node.name,
      },
      { kind: 'zone', id: 'customers_stats', resource: 'customers', name: 'stats' }
    )
  })

  test('serve a zone with its args tail and the ID header', async ({ assert }) => {
    const routes = backlitRoutes(makeApp())

    // The zone echoes its param and its ID. Without the header, the zone
    // answers under its default ID ([[0208]]).
    const byDefault = await routes.request('/customers/zones/orders/42')
    assert.deepEqual(await byDefault.json(), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'zone',
        id: 'customers_orders_42',
        resource: 'customers',
        name: 'orders',
        args: ['42'],
        slots: { content: [{ kind: 'callout', text: '42 customers_orders_42' }] },
      },
    })

    const explicit = await routes.request('/customers/zones/orders/42', {
      headers: { 'X-Backlit-Zone-Id': 'recent_orders' },
    })
    const body = (await explicit.json()) as {
      node: { id: string; slots: { content: { text: string }[] } }
    }
    assert.equal(body.node.id, 'recent_orders')
    assert.equal(body.node.slots.content[0]!.text, '42 recent_orders')
  })

  test('answer a missing zone with its not-found code', async ({ assert }) => {
    const routes = backlitRoutes(makeApp())

    const response = await routes.request('/customers/zones/missing')
    assert.equal(response.status, 404)
    assert.deepEqual(await response.json(), {
      kind: 'error',
      status: 404,
      code: 'E_ZONE_NOT_FOUND',
    })
  })

  test('run an action and map each result to its status', async ({ assert }) => {
    const routes = backlitRoutes(makeApp())

    const created = await post(routes, '/customers/actions/create', '{"name":"Ada"}')
    assert.equal(created.status, 200)
    assert.deepEqual(await created.json(), {
      kind: 'success',
      status: 200,
      notifications: [{ text: 'Created Ada.' }],
    })

    const rejected = await post(routes, '/customers/actions/reject', '{}')
    assert.equal(rejected.status, 422)
    assert.deepEqual(await rejected.json(), {
      kind: 'error',
      status: 422,
      code: 'E_ACTION_VALIDATION_FAILED',
      errors: [{ message: 'name is required' }],
    })

    const unreadable = await post(routes, '/customers/actions/create', 'not json')
    assert.equal(unreadable.status, 400)
    assert.deepEqual(await unreadable.json(), {
      kind: 'error',
      status: 400,
      code: 'E_INVALID_BODY',
    })
  })

  test('send a redirect response with its status and no Location header', async ({ assert }) => {
    const routes = backlitRoutes(makeApp())

    const response = await post(routes, '/customers/actions/rename/42', '{"name":"Ada"}')

    // The redirect is protocol data, not an HTTP redirect: the client reads
    // the body, whatever the status ([[0107]]).
    assert.equal(response.status, 302)
    assert.isNull(response.headers.get('Location'))
    assert.deepEqual(await response.json(), {
      kind: 'redirect',
      status: 302,
      target: { kind: 'view', resource: 'customers', view: 'detail', args: ['42'] },
    })
  })

  test('return one not-found code per address segment that can miss', async ({ assert }) => {
    const routes = backlitRoutes(makeApp())

    const cases: [Response | Promise<Response>, string][] = [
      [routes.request('/ghosts/list'), 'E_RESOURCE_NOT_FOUND'],
      [routes.request('/customers/missing'), 'E_VIEW_NOT_FOUND'],
      [routes.request('/customers/detail'), 'E_VIEW_NOT_FOUND'],
      [post(routes, '/customers/actions/missing', '{}'), 'E_ACTION_NOT_FOUND'],
      [post(routes, '/customers/actions/create/7', '{}'), 'E_ACTION_NOT_FOUND'],
      [routes.request('/customers/lookups/missing'), 'E_LOOKUP_NOT_FOUND'],
      [routes.request('/customers/lookups/picker/CA'), 'E_LOOKUP_NOT_FOUND'],
      [routes.request('/customers/lookups/byCountry'), 'E_LOOKUP_NOT_FOUND'],
    ]

    for (const [request, code] of cases) {
      const response = await request
      assert.equal(response.status, 404)
      assert.deepEqual(await response.json(), { kind: 'error', status: 404, code })
    }
  })

  test('serve a lookup with and without a search query', async ({ assert }) => {
    const routes = backlitRoutes(makeApp())

    const node = {
      kind: 'lookup',
      fields: [
        { kind: 'text', name: 'id', label: '' },
        { kind: 'text', name: 'name', label: '' },
      ],
      data: [{ id: '1', name: 'Ada' }],
    }

    const searched = await routes.request('/customers/lookups/picker?searchQuery=ada')
    assert.equal(searched.status, 200)
    assert.deepEqual(await searched.json(), { kind: 'success', status: 200, node })

    const opened = await routes.request('/customers/lookups/picker')
    assert.equal(opened.status, 200)
    assert.deepEqual(await opened.json(), { kind: 'success', status: 200, node })
  })

  test('serve a lookup with params, and decode the args tail', async ({ assert }) => {
    const routes = backlitRoutes(makeApp())

    // The lookup echoes its param as the id and the search query as the name,
    // so both halves of the address read back ([[0154]]).
    const response = await routes.request('/customers/lookups/byCountry/a%2Fb?searchQuery=ada')
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'lookup',
        fields: [
          { kind: 'text', name: 'id', label: '' },
          { kind: 'text', name: 'name', label: '' },
        ],
        data: [{ id: 'a/b', name: 'ada' }],
      },
    })
  })

  test('mount under any prefix the host chooses', async ({ assert }) => {
    const server = new Hono()
    server.route('/api', backlitRoutes(makeApp()))

    const response = await server.request('/api/customers/list')
    assert.equal(response.status, 200)
  })
})

test.group('backlitRoutes | cookie jar', () => {
  test('sign a cookie, read it back, and read a tampered one as undefined', async ({ assert }) => {
    const routes = backlitRoutes(makeCookieApp(), { cookieSecret: 'a-secret-for-the-specs' })

    const written = await post(routes, '/session/actions/touch', '{"value":"ada"}')
    const header = written.headers.get('Set-Cookie') ?? ''
    assert.match(header, /^session=ada\.[^;]+;/)
    assert.include(header, 'HttpOnly')
    assert.equal(await notificationOf(written), 'none')

    const cookie = header.split(';')[0]!
    const read = await post(routes, '/session/actions/touch', '{"value":"ada"}', cookie)
    assert.equal(await notificationOf(read), 'ada')

    const tampered = cookie.replace('session=ada', 'session=eve')
    const rejected = await post(routes, '/session/actions/touch', '{"value":"ada"}', tampered)
    assert.equal(await notificationOf(rejected), 'none')
  })

  test('read and write plain cookies without a secret', async ({ assert }) => {
    const routes = backlitRoutes(makeCookieApp())

    const written = await post(routes, '/session/actions/touch', '{"value":"ada"}')
    const header = written.headers.get('Set-Cookie') ?? ''
    assert.match(header, /^session=ada;/)

    const read = await post(routes, '/session/actions/touch', '{"value":"ada"}', 'session=ada')
    assert.equal(await notificationOf(read), 'ada')
  })

  test('delete a cookie', async ({ assert }) => {
    const routes = backlitRoutes(makeCookieApp())

    const deleted = await post(routes, '/session/actions/touch', '{}', 'session=ada')
    assert.match(deleted.headers.get('Set-Cookie') ?? '', /^session=; Max-Age=0;/)
    assert.equal(await notificationOf(deleted), 'ada')
  })
})
