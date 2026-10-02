/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { afterEach, describe, expect, test, vi } from 'vitest'

import { createClient } from '../src/client.ts'

afterEach(() => {
  vi.unstubAllGlobals()
})

function stubFetch(handler: (url: string) => Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: string | URL) => Promise.resolve(handler(String(input))))
  )
}

describe('createClient', () => {
  test('getManifest fetches /manifest and parses it', async () => {
    const manifest = { preferences: { title: 'App' }, areas: {} }
    stubFetch(() => new Response(JSON.stringify(manifest), { status: 200 }))

    const client = createClient({ baseUrl: 'http://host.test' })

    expect(await client.getManifest()).toEqual(manifest)
    expect(fetch).toHaveBeenCalledWith('http://host.test/manifest')
  })

  test('getManifest throws E_REQUEST_FAILED on a failed request', async () => {
    stubFetch(() => new Response('boom', { status: 500 }))

    const client = createClient({ baseUrl: 'http://host.test' })

    await expect(client.getManifest()).rejects.toThrow(/status 500/)
  })

  test('getView fetches the address and strips a trailing slash from baseUrl', async () => {
    const response = {
      kind: 'success',
      status: 200,
      node: { kind: 'view', id: 'list', slots: { content: [] } },
    }
    stubFetch(() => new Response(JSON.stringify(response), { status: 200 }))

    const client = createClient({ baseUrl: 'http://host.test/' })

    expect(await client.getView('users', 'list')).toEqual(response)
    expect(fetch).toHaveBeenCalledWith('http://host.test/users/list', undefined)
  })

  test('getView serializes the search state in protocol spelling', async () => {
    const response = {
      kind: 'success',
      status: 200,
      node: { kind: 'view', id: 'list', slots: { content: [] } },
    }
    stubFetch(() => new Response(JSON.stringify(response), { status: 200 }))

    const client = createClient({ baseUrl: 'http://host.test' })
    await client.getView('orders', 'overview', undefined, {
      cancelled: 'true',
      queue: { status: ['paid', 'pending'] },
    })

    expect(fetch).toHaveBeenCalledWith(
      'http://host.test/orders/overview?cancelled=true&queue[status]=paid&queue[status]=pending',
      undefined
    )
  })

  test('getView sends no question mark for an empty search state', async () => {
    const response = {
      kind: 'success',
      status: 200,
      node: { kind: 'view', id: 'list', slots: { content: [] } },
    }
    stubFetch(() => new Response(JSON.stringify(response), { status: 200 }))

    const client = createClient({ baseUrl: 'http://host.test' })
    await client.getView('orders', 'overview', undefined, {})

    expect(fetch).toHaveBeenCalledWith('http://host.test/orders/overview', undefined)
  })

  test('getZone requests the zone address and carries the full search state', async () => {
    const response = {
      kind: 'success',
      status: 200,
      node: {
        kind: 'zone',
        id: 'orders_queue',
        name: 'queue',
        resource: 'orders',
        slots: { content: [] },
      },
    }
    stubFetch(() => new Response(JSON.stringify(response), { status: 200 }))

    const client = createClient({ baseUrl: 'http://host.test' })
    await client.getZone('orders', 'queue', undefined, 'orders_queue', {
      cancelled: 'true',
      orders_queue: { search: 'boots' },
    })

    expect(fetch).toHaveBeenCalledWith(
      'http://host.test/orders/zones/queue?cancelled=true&orders_queue[search]=boots',
      { headers: { 'X-Backlit-Zone-Id': 'orders_queue' } }
    )
  })

  test('getZone puts the args in the address tail and the ID in a header', async () => {
    const response = {
      kind: 'success',
      status: 200,
      node: {
        kind: 'zone',
        id: 'done_todos',
        name: 'list',
        resource: 'todos',
        args: ['a/b'],
        slots: { content: [] },
      },
    }
    stubFetch(() => new Response(JSON.stringify(response), { status: 200 }))

    const client = createClient({ baseUrl: 'http://host.test' })
    await client.getZone('todos', 'list', ['a/b'], 'done_todos', undefined, { mode: 'drawer' })

    expect(fetch).toHaveBeenCalledWith('http://host.test/todos/zones/list/a%2Fb', {
      headers: { 'X-Backlit-Zone-Id': 'done_todos', 'X-Backlit-Mode': 'drawer' },
    })
  })

  test('getView returns the error response for a missing view', async () => {
    const response = { kind: 'error', status: 404, code: 'E_VIEW_NOT_FOUND' }
    stubFetch(() => new Response(JSON.stringify(response), { status: 404 }))

    const client = createClient({ baseUrl: 'http://host.test' })

    expect(await client.getView('users', 'missing')).toEqual(response)
  })

  test('getView returns a redirect response despite its 3xx status', async () => {
    const response = {
      kind: 'redirect',
      status: 302,
      target: { kind: 'view', resource: 'users', view: 'list' },
    }
    stubFetch(() => new Response(JSON.stringify(response), { status: 302 }))

    const client = createClient({ baseUrl: 'http://host.test' })

    expect(await client.getView('users', 'old')).toEqual(response)
  })

  test('getView throws E_REQUEST_FAILED on a body that is not a protocol response', async () => {
    stubFetch(() => new Response('not found', { status: 404 }))

    const client = createClient({ baseUrl: 'http://host.test' })

    await expect(client.getView('users', 'missing')).rejects.toThrow(
      /status 404 without a protocol body/
    )
  })

  test('getView throws E_REQUEST_FAILED on a JSON body without a valid kind', async () => {
    stubFetch(() => new Response(JSON.stringify({ error: 'nope' }), { status: 200 }))

    const client = createClient({ baseUrl: 'http://host.test' })

    await expect(client.getView('users', 'list')).rejects.toThrow(
      /status 200 without a protocol body/
    )
  })

  test('getView throws E_REQUEST_FAILED when the network fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('fetch failed')))
    )

    const client = createClient({ baseUrl: 'http://host.test' })

    await expect(client.getView('users', 'list')).rejects.toThrow(/network failure/)
  })
})
