/*
 * @backlit/adonisjs
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { makeServer } from './helpers.ts'

/** Reads the text of the one notification an action response holds. */
async function notificationOf(response: Response) {
  const body = (await response.json()) as { notifications: { text: string }[] }
  return body.notifications[0]!.text
}

test.group('backlitRoutes', () => {
  test('serve the manifest as a bare payload', async ({ assert, cleanup }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    const response = await server.request('/manifest')

    assert.equal(response.status, 200)
    const manifest = (await response.json()) as { areas: Record<string, unknown> }
    assert.properties(manifest, ['preferences', 'areas', 'extensions'])
    assert.properties(manifest.areas, ['main'])
  })

  test('serve a view with its status, and decode the args tail', async ({ assert, cleanup }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    const list = await server.request('/customers/list')
    assert.equal(list.status, 200)
    const listBody = (await list.json()) as { kind: string; node: { title: string } }
    assert.equal(listBody.kind, 'success')
    assert.equal(listBody.node.title, 'Customers')

    // The detail view echoes its param as the title, so the decoded segment
    // reads back ([[0094]], [[0098]]).
    const detail = await server.request('/customers/detail/a%2Fb')
    const detailBody = (await detail.json()) as { node: { title: string } }
    assert.equal(detailBody.node.title, 'a/b')
  })

  test('serve a zone at its own address', async ({ assert, cleanup }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    const response = await server.request('/customers/zones/stats')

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

  test('serve a zone with its args tail and the ID header', async ({ assert, cleanup }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    // The zone echoes its param and its ID. Without the header, the zone
    // answers under its default ID ([[0208]]).
    const byDefault = await server.request('/customers/zones/orders/42')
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

    const explicit = await server.request('/customers/zones/orders/42', {
      headers: { 'X-Backlit-Zone-Id': 'recent_orders' },
    })
    const body = (await explicit.json()) as {
      node: { id: string; slots: { content: { text: string }[] } }
    }
    assert.equal(body.node.id, 'recent_orders')
    assert.equal(body.node.slots.content[0]!.text, '42 recent_orders')
  })

  test('answer a missing zone with its not-found code', async ({ assert, cleanup }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    const response = await server.request('/customers/zones/missing')
    assert.equal(response.status, 404)
    assert.deepEqual(await response.json(), {
      kind: 'error',
      status: 404,
      code: 'E_ZONE_NOT_FOUND',
    })
  })

  test('run an action and map each result to its status', async ({ assert, cleanup }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    const created = await server.post('/customers/actions/create', '{"name":"Ada"}')
    assert.equal(created.status, 200)
    assert.deepEqual(await created.json(), {
      kind: 'success',
      status: 200,
      notifications: [{ text: 'Created Ada.' }],
    })

    const rejected = await server.post('/customers/actions/reject', '{}')
    assert.equal(rejected.status, 422)
    assert.deepEqual(await rejected.json(), {
      kind: 'error',
      status: 422,
      code: 'E_ACTION_VALIDATION_FAILED',
      errors: [{ message: 'name is required' }],
    })
  })

  test('answer an action without a payload with E_INVALID_BODY', async ({ assert, cleanup }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    const response = await server.request('/customers/actions/create', { method: 'POST' })

    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), {
      kind: 'error',
      status: 400,
      code: 'E_INVALID_BODY',
    })
  })

  test('leave an unreadable payload to the body parser', async ({ assert, cleanup }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    // The body parser runs before the router, so the route never sees these
    // requests and the host exception handler writes the failure. The status
    // is the host's — 400 for text that is not JSON, 422 for JSON that is not
    // an object — and the body is not a protocol response ([[0107]]).
    for (const body of ['{oops', 'not json']) {
      const response = await server.post('/customers/actions/create', body)

      assert.isAtLeast(response.status, 400)
      assert.isBelow(response.status, 500)
      assert.notInclude(await response.text(), '"kind"')
    }
  })

  test('send a redirect response with its status and no Location header', async ({
    assert,
    cleanup,
  }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    const response = await server.post('/customers/actions/rename/42', '{"name":"Ada"}')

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

  test('return one not-found code per address segment that can miss', async ({
    assert,
    cleanup,
  }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    const cases: [Promise<Response>, string][] = [
      [server.request('/ghosts/list'), 'E_RESOURCE_NOT_FOUND'],
      [server.request('/customers/missing'), 'E_VIEW_NOT_FOUND'],
      [server.request('/customers/detail'), 'E_VIEW_NOT_FOUND'],
      [server.post('/customers/actions/missing', '{}'), 'E_ACTION_NOT_FOUND'],
      [server.post('/customers/actions/create/7', '{}'), 'E_ACTION_NOT_FOUND'],
      [server.request('/customers/lookups/missing'), 'E_LOOKUP_NOT_FOUND'],
      [server.request('/customers/lookups/picker/CA'), 'E_LOOKUP_NOT_FOUND'],
      [server.request('/customers/lookups/byCountry'), 'E_LOOKUP_NOT_FOUND'],
    ]

    for (const [request, code] of cases) {
      const response = await request
      assert.equal(response.status, 404)
      assert.deepEqual(await response.json(), { kind: 'error', status: 404, code })
    }
  })

  test('serve a lookup with and without a search query', async ({ assert, cleanup }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    const node = {
      kind: 'lookup',
      fields: [
        { kind: 'text', name: 'id', label: '' },
        { kind: 'text', name: 'name', label: '' },
      ],
      data: [{ id: '1', name: 'Ada' }],
    }

    const searched = await server.request('/customers/lookups/picker?searchQuery=ada')
    assert.equal(searched.status, 200)
    assert.deepEqual(await searched.json(), { kind: 'success', status: 200, node })

    const opened = await server.request('/customers/lookups/picker')
    assert.equal(opened.status, 200)
    assert.deepEqual(await opened.json(), { kind: 'success', status: 200, node })
  })

  test('serve a lookup with params, and decode the args tail', async ({ assert, cleanup }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    // The lookup echoes its param as the id and the search query as the name,
    // so both halves of the address read back ([[0154]]).
    const response = await server.request('/customers/lookups/byCountry/a%2Fb?searchQuery=ada')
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

  test('mount under any prefix the host chooses', async ({ assert, cleanup }) => {
    const server = await makeServer('/api')
    cleanup(() => server.close())

    const response = await server.request('/api/customers/list')
    assert.equal(response.status, 200)

    // The tail is read from the path, and the path carries the prefix. An
    // arg must still read back through it ([[0094]]).
    const detail = await server.request('/api/customers/detail/a%2Fb')
    const body = (await detail.json()) as { node: { title: string } }
    assert.equal(body.node.title, 'a/b')
  })
})

test.group('backlitRoutes | cookie jar', () => {
  test('sign a cookie, read it back, and read a tampered one as undefined', async ({
    assert,
    cleanup,
  }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    // AdonisJS signs the cookie with the app key, so the value is not plain.
    const written = await server.post('/customers/actions/touch', '{"value":"ada"}')
    const header = written.headers.get('Set-Cookie') ?? ''
    assert.match(header, /^session=[^;]+;/)
    assert.notMatch(header, /^session=ada;/)
    assert.include(header, 'HttpOnly')
    assert.equal(await notificationOf(written), 'none')

    const cookie = header.split(';')[0]!
    const read = await server.post('/customers/actions/touch', '{"value":"ada"}', cookie)
    assert.equal(await notificationOf(read), 'ada')

    const rejected = await server.post('/customers/actions/touch', '{"value":"ada"}', 'session=ada')
    assert.equal(await notificationOf(rejected), 'none')
  })

  test('delete a cookie', async ({ assert, cleanup }) => {
    const server = await makeServer()
    cleanup(() => server.close())

    const deleted = await server.post('/customers/actions/touch', '{}')
    assert.match(deleted.headers.get('Set-Cookie') ?? '', /^session=;/)
  })
})
