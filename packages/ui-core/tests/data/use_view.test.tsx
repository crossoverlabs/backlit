import { expect, onTestFinished, test, vi } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import { useRouter, useView, useViewAddress } from '../../src/main.ts'
import { moveClock } from '../helpers/clock.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import {
  createManifestResponse,
  createTestServer,
  errorResponse,
  noteBlock,
  successResponse,
} from '../helpers/test_server.ts'

test('useView gives the state "loading" and no content while the first request runs', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  server.delayResponses('/backlit/views/invoices/show/42')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('loading')
  expect(result.current.content).toEqual([])
})

test('useView gives the content of "/backlit/views/invoices/show/42" with the state "ready"', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('ready')
  expect(result.current.content).toEqual([noteBlock('Invoice 42')])
  expect(result.current.error).toBeNull()
})

test('useView at the base path "/admin" loads the home view of the manifest', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({
      home: { resource: 'invoices', view: 'index' },
    }),
    '/backlit/views/invoices/index': successResponse([noteBlock('All invoices')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/admin',
    fetch: server.fetch,
    basePath: '/admin',
  })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.content).toEqual([noteBlock('All invoices')])
})

test('useView percent-encodes each arg in the path of its request', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/a%2Fb': successResponse([noteBlock('Invoice a/b')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/a%2Fb',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.content).toEqual([noteBlock('Invoice a/b')])
})

test('a navigation gives the state "refreshing" with the old content while the new view loads', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.content).toEqual([noteBlock('Invoice 42')])
  server.delayResponses('/backlit/views/customers/index')

  result.current.navigate('/customers/index')

  await expect.poll(() => result.current.view.state).toBe('refreshing')
  expect(result.current.view.content).toEqual([noteBlock('Invoice 42')])
})

test('after a navigation, useView gives the content of the new view with the state "ready"', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.content).toEqual([noteBlock('Invoice 42')])

  result.current.navigate('/customers/index')

  await expect.poll(() => result.current.view.content).toEqual([noteBlock('Northwind')])
  expect(result.current.view.state).toBe('ready')
})

test('a navigation before the view loads aborts the request of the left view', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  server.delayResponses('/backlit/views/invoices/show/42')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => server.requestsForUrl('/backlit/views/invoices/show/42').length).toBe(1)

  result.current.navigate('/customers/index')

  await expect.poll(() => result.current.view.content).toEqual([noteBlock('Northwind')])
  expect(
    server
      .requestsForUrl('/backlit/views/invoices/show/42')
      .map((request) => request.signal?.aborted)
  ).toEqual([true])
})

test('an error response with the status 404 and "Invoice not found" gives the state "error" with that status and message', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': errorResponse(404, 'Invoice not found'),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('error')
  expect(result.current.error).toEqual({ status: 404, message: 'Invoice not found' })
})

test('a view response of the type "text/html" with the status 502 gives the state "error" with the status 502 and no message', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': {
      status: 502,
      contentType: 'text/html',
      body: '<h1>Bad gateway</h1>',
    },
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('error')
  expect(result.current.error).toEqual({ status: 502 })
})

test('a request that gets no response gives the state "error" with the status 0', async () => {
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: () => Promise.reject(new TypeError('Failed to fetch')),
  })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('error')
  expect(result.current.error).toEqual({ status: 0 })
})

test('a failed view request is not tried again', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': {
      status: 502,
      contentType: 'text/html',
      body: 'Bad gateway',
    },
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })
  await expect.poll(() => result.current.state).toBe('error')

  expect(server.requestsForUrl('/backlit/views/invoices/show/42')).toHaveLength(1)
})

test('useView gives slow true when its request runs for 3000ms, and false at 2999ms', async () => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  server.delayResponses('/backlit/views/invoices/show/42')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await moveClock(2999)
  expect(result.current.slow).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.slow).toBe(true)
})

test('useView gives slow false again when its slow request ends', async () => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  server.delayResponses('/backlit/views/invoices/show/42')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })
  vi.advanceTimersByTime(3000)
  vi.useRealTimers()
  await expect.poll(() => result.current.slow).toBe(true)

  server.sendNextResponse('/backlit/views/invoices/show/42')

  await expect.poll(() => result.current.state).toBe('ready')
  expect(result.current.slow).toBe(false)
})

test('useView with the address null, outside the base path, sends no request and gives the state "loading"', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/reports/sales/2026',
    fetch: server.fetch,
    basePath: '/admin',
  })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect
    .poll(() => server.recordedRequests.map((request) => request.url))
    .toEqual(['/backlit/manifest'])
  expect(result.current.state).toBe('loading')
})

test.each([
  { contentType: 'application/vnd.backlit+json; charset=utf-8' },
  { contentType: 'Application/Vnd.Backlit+JSON' },
])('a view response of the type "$contentType" is a Backlit response', async ({ contentType }) => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': {
      ...successResponse([noteBlock('Invoice 42')]),
      contentType,
    },
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('ready')
  expect(result.current.content).toEqual([noteBlock('Invoice 42')])
})

test.each([
  {
    description: 'a success response with no content',
    body: { backlit: '0.4.0', type: 'success', status: 200 },
  },
  {
    description: 'a redirect response',
    body: {
      backlit: '0.4.0',
      type: 'redirect',
      status: 200,
      to: { resource: 'sessions', view: 'create' },
    },
  },
])('a view that gives $description is "ready" with no content', async ({ body }) => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': { body },
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/customers/index',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.content).toEqual([noteBlock('Northwind')])

  result.current.navigate('/invoices/show/42')

  await expect.poll(() => result.current.view.content).toEqual([])
  expect(result.current.view.state).toBe('ready')
})

test('useView marks a request as slow at the configured threshold of 500 ms', async () => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  server.delayResponses('/backlit/views/invoices/show/42')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 500,
  })
  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await moveClock(499)
  expect(result.current.slow).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.slow).toBe(true)
})

test('a navigation while the request is slow starts the new request not slow', async () => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  server.delayResponses('/backlit/views/invoices/show/42')
  server.delayResponses('/backlit/views/customers/index')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
    }),
    { wrapper: Provider }
  )
  vi.advanceTimersByTime(3000)
  vi.useRealTimers()
  await expect.poll(() => result.current.view.slow).toBe(true)

  result.current.navigate('/customers/index')

  await expect.poll(() => server.requestsForUrl('/backlit/views/customers/index').length).toBe(1)
  await expect.poll(() => result.current.view.slow).toBe(false)
})
