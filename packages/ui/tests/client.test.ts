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
    const manifest = { preferences: { title: 'App' }, navigation: [] }
    stubFetch(() => new Response(JSON.stringify(manifest), { status: 200 }))

    const client = createClient({ baseUrl: 'http://host.test' })

    expect(await client.getManifest()).toEqual(manifest)
    expect(fetch).toHaveBeenCalledWith('http://host.test/manifest')
  })

  test('getView fetches the address and strips a trailing slash from baseUrl', async () => {
    const node = { kind: 'view', id: 'list', slots: { content: [] } }
    stubFetch(() => new Response(JSON.stringify(node), { status: 200 }))

    const client = createClient({ baseUrl: 'http://host.test/' })

    expect(await client.getView('users', 'list')).toEqual(node)
    expect(fetch).toHaveBeenCalledWith('http://host.test/users/list')
  })

  test('getView returns null for a missing view', async () => {
    stubFetch(() => new Response('not found', { status: 404 }))

    const client = createClient({ baseUrl: 'http://host.test' })

    expect(await client.getView('users', 'missing')).toBeNull()
  })

  test('getManifest throws E_REQUEST_FAILED on a failed request', async () => {
    stubFetch(() => new Response('boom', { status: 500 }))

    const client = createClient({ baseUrl: 'http://host.test' })

    await expect(client.getManifest()).rejects.toThrowError(/responded with 500/)
  })
})
