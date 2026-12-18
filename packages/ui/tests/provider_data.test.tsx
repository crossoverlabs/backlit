import type { ZoneNode } from '@usebacklit/protocol'
import { http, HttpResponse } from 'msw'
import { expect, onTestFinished, vi } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import {
  E_MISSING_DATA_PROVIDER,
  useManifest,
  useRefresh,
  useView,
  useViewAddress,
  useZone,
} from '../src/main.ts'
import { appManifest, BACKLIT_MEDIA_TYPE, successResponse } from './fixtures/responses.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'
import type {} from './helpers/blocks.tsx'
import { moveClock } from './helpers/clock.ts'
import { test } from './helpers/test.ts'

test('with the endpoint "/api/admin", useManifest requests "/api/admin/manifest" through the fetch of the app, and gives "Acme admin"', async ({
  worker,
}) => {
  const requestedUrls: string[] = []
  const customFetch: typeof globalThis.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    requestedUrls.push(url)
    return globalThis.fetch(input, init)
  }
  worker.use(
    http.get('/api/admin/manifest', () =>
      HttpResponse.json(
        { ...appManifest, title: 'Acme admin' },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({
    endpoint: '/api/admin',
    fetch: customFetch,
  })

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('ready')
  expect(result.current.manifest?.title).toBe('Acme admin')
  expect(requestedUrls).toEqual(['/api/admin/manifest'])
})

test('with no fetch, useManifest requests "/backlit/manifest" of the server through the fetch of the platform', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        { ...appManifest, title: 'Acme admin' },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider()

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('ready')
  expect(result.current.manifest?.title).toBe('Acme admin')
})

test('a custom threshold marks the manifest request as slow at 500 ms and not at 499 ms', async ({
  worker,
}) => {
  vi.useFakeTimers()
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingManifest = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingManifest.resolve(undefined)
    vi.useRealTimers()
  })
  worker.use(
    http.get('/backlit/manifest', async () => {
      manifestRequested.resolve(undefined)
      await pendingManifest.promise
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider({ slowAfterMilliseconds: 500 })
  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })
  await manifestRequested.promise

  await moveClock(499)
  expect(result.current.slow).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.slow).toBe(true)
})

test('the default threshold marks the manifest request as slow at 3000 ms and not at 2999 ms', async ({
  worker,
}) => {
  vi.useFakeTimers()
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingManifest = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingManifest.resolve(undefined)
    vi.useRealTimers()
  })
  worker.use(
    http.get('/backlit/manifest', async () => {
      manifestRequested.resolve(undefined)
      await pendingManifest.promise
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()
  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })
  await manifestRequested.promise

  await moveClock(2999)
  expect(result.current.slow).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.slow).toBe(true)
})

test.for([
  {
    basePath: '/admin',
    path: '/admin/invoices/show/42',
    label: 'invoices.show with arg 42',
    address: { resource: 'invoices', view: 'show', args: ['42'] },
  },
  {
    basePath: '/admin',
    path: '/admin',
    label: 'the home view invoices.index',
    address: { resource: 'invoices', view: 'index', args: [] },
  },
])(
  'with basePath $basePath, useViewAddress at $path gives $label',
  async ({ basePath, path, address }, { worker }) => {
    const manifestRequested = Promise.withResolvers<undefined>()
    worker.use(
      http.get('/backlit/manifest', () => {
        manifestRequested.resolve(undefined)
        return HttpResponse.json(
          { ...appManifest, home: { resource: 'invoices', view: 'index' } },
          { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
        )
      })
    )
    const { Provider } = createBacklitTestProvider({ initialPath: path, basePath })

    const { result } = await renderHook(() => useViewAddress(), { wrapper: Provider })

    await expect.poll(() => result.current).toEqual(address)
    await manifestRequested.promise
  }
)

test('with no basePath, useViewAddress at "/invoices/show/42" gives the view "invoices.show" with the arg "42"', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(() => useViewAddress(), { wrapper: Provider })

  await expect
    .poll(() => result.current)
    .toEqual({
      resource: 'invoices',
      view: 'show',
      args: ['42'],
    })
  await manifestRequested.promise
})

test('useView at "/invoices/show/42" requests "/backlit/views/invoices/show/42", and shows its note "Invoice 42"', async ({
  worker,
}) => {
  const requestedUrls: string[] = []
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', ({ request }) => {
      requestedUrls.push(new URL(request.url).pathname)
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      requestedUrls.push(new URL(request.url).pathname)
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createBacklitTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('ready')
  await manifestRequested.promise
  expect(result.current.content).toEqual([{ kind: 'note', title: 'Invoice 42' }])
  expect(requestedUrls.toSorted()).toEqual(['/backlit/manifest', '/backlit/views/invoices/show/42'])
})

test('useZone shows the note "Total 120" that its parent sends inline, with no request', async ({
  worker,
}) => {
  const requestedUrls: string[] = []
  worker.use(
    http.all('/backlit/*', ({ request }) => {
      requestedUrls.push(new URL(request.url).pathname)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const totalsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.totals:42',
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Total 120' }] },
  }
  const { Provider } = createBacklitTestProvider()

  const { result } = await renderHook(() => useZone(totalsZone), { wrapper: Provider })

  expect(result.current.state).toBe('ready')
  expect(result.current.content).toEqual([{ kind: 'note', title: 'Total 120' }])
  expect(requestedUrls).toEqual([])
})

test('useManifest outside a BacklitProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useManifest())

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
})

test('with the endpoint "/api/admin" and basePath "/admin", useView at "/admin/invoices/show/42" requests "/api/admin/views/invoices/show/42"', async ({
  worker,
}) => {
  const requestedUrls: string[] = []
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/api/admin/manifest', ({ request }) => {
      requestedUrls.push(new URL(request.url).pathname)
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/api/admin/views/invoices/show/42', ({ request }) => {
      requestedUrls.push(new URL(request.url).pathname)
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createBacklitTestProvider({
    initialPath: '/admin/invoices/show/42',
    endpoint: '/api/admin',
    basePath: '/admin',
  })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('ready')
  await manifestRequested.promise
  expect(result.current.content).toEqual([{ kind: 'note', title: 'Invoice 42' }])
  expect(requestedUrls.toSorted()).toEqual([
    '/api/admin/manifest',
    '/api/admin/views/invoices/show/42',
  ])
})

test('useRefresh reloads the mounted view through BacklitProvider and shows its new note "Invoice 42 paid"', async ({
  worker,
}) => {
  const requestedUrls: string[] = []
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', ({ request }) => {
      requestedUrls.push(new URL(request.url).pathname)
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      requestedUrls.push(new URL(request.url).pathname)
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createBacklitTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(
    () => ({ view: useView(useViewAddress()), refresh: useRefresh() }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', title: 'Invoice 42' }])
  await manifestRequested.promise

  worker.use(
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      requestedUrls.push(new URL(request.url).pathname)
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42 paid' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  await result.current.refresh()

  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', title: 'Invoice 42 paid' }])
  expect(requestedUrls.toSorted()).toEqual([
    '/backlit/manifest',
    '/backlit/views/invoices/show/42',
    '/backlit/views/invoices/show/42',
  ])
})

test('useRefresh with zones reloads the named zone through BacklitProvider and shows its new note "Total 180"', async ({
  worker,
}) => {
  const requestedUrls: string[] = []
  const totalsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.totals:42',
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Total 120' }] },
  }
  worker.use(
    http.get('/backlit/zones/invoices/totals/42', ({ request }) => {
      requestedUrls.push(new URL(request.url).pathname)
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...totalsZone, slots: { content: [{ kind: 'note', title: 'Total 180' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createBacklitTestProvider()

  const { result } = await renderHook(
    () => ({ zone: useZone(totalsZone), refresh: useRefresh() }),
    {
      wrapper: Provider,
    }
  )
  expect(result.current.zone.content).toEqual([{ kind: 'note', title: 'Total 120' }])

  await result.current.refresh({ zones: ['invoices.totals:42'] })

  await expect
    .poll(() => result.current.zone.content)
    .toEqual([{ kind: 'note', title: 'Total 180' }])
  expect(requestedUrls).toEqual(['/backlit/zones/invoices/totals/42'])
})

test('useRefresh outside a BacklitProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useRefresh())

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
})
