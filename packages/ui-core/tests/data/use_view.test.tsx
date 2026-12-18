import { expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { moveClock } from '../helpers/clock.ts'
import { ViewProbe } from '../helpers/data_probes.tsx'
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

  await render(<ViewProbe />, { wrapper: Provider })

  await expect.element(page.getByText('view state: loading', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 42', { exact: true })).not.toBeInTheDocument()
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

  await render(<ViewProbe />, { wrapper: Provider })

  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  await expect.element(page.getByText('view state: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('view error: null', { exact: true })).toBeVisible()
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

  await render(<ViewProbe />, { wrapper: Provider })

  await expect.element(page.getByText('All invoices', { exact: true })).toBeVisible()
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

  await render(<ViewProbe />, { wrapper: Provider })

  await expect.element(page.getByText('Invoice a/b', { exact: true })).toBeVisible()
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
  await render(<ViewProbe links={['/customers/index']} />, { wrapper: Provider })
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/views/customers/index')

  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))

  await expect.element(page.getByText('view state: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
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
  await render(<ViewProbe links={['/customers/index']} />, { wrapper: Provider })
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))

  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()
  await expect.element(page.getByText('view state: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 42', { exact: true })).not.toBeInTheDocument()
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
  await render(<ViewProbe links={['/customers/index']} />, { wrapper: Provider })
  await expect.poll(() => server.requestsForUrl('/backlit/views/invoices/show/42').length).toBe(1)

  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))

  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()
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

  await render(<ViewProbe />, { wrapper: Provider })

  await expect.element(page.getByText('view state: error', { exact: true })).toBeVisible()
  await expect
    .element(
      page.getByText('view error: {"status":404,"message":"Invoice not found"}', { exact: true })
    )
    .toBeVisible()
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

  await render(<ViewProbe />, { wrapper: Provider })

  await expect.element(page.getByText('view state: error', { exact: true })).toBeVisible()
  await expect.element(page.getByText('view error: {"status":502}', { exact: true })).toBeVisible()
})

test('a request that gets no response gives the state "error" with the status 0', async () => {
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: () => Promise.reject(new TypeError('Failed to fetch')),
  })

  await render(<ViewProbe />, { wrapper: Provider })

  await expect.element(page.getByText('view error: {"status":0}', { exact: true })).toBeVisible()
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

  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('view state: error', { exact: true })).toBeVisible()

  expect(server.requestsForUrl('/backlit/views/invoices/show/42')).toHaveLength(1)
})

test('useView gives slow "yes" when its request runs for 3000ms, and "no" at 2999ms', async () => {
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
  await render(<ViewProbe />, { wrapper: Provider })

  await moveClock(2999)
  expect(page.getByText('view slow: no', { exact: true }).query()).not.toBeNull()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('view slow: yes', { exact: true })).toBeVisible()
})

test('useView gives slow "no" again when its slow request ends', async () => {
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
  await render(<ViewProbe />, { wrapper: Provider })
  vi.advanceTimersByTime(3000)
  vi.useRealTimers()
  await expect.element(page.getByText('view slow: yes', { exact: true })).toBeVisible()

  server.sendNextResponse('/backlit/views/invoices/show/42')

  await expect.element(page.getByText('view state: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('view slow: no', { exact: true })).toBeVisible()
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

  await render(<ViewProbe />, { wrapper: Provider })

  await expect.element(page.getByText('view state: loading', { exact: true })).toBeVisible()
  expect(server.recordedRequests.map((request) => request.url)).toEqual(['/backlit/manifest'])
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

  await render(<ViewProbe />, { wrapper: Provider })

  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  await expect.element(page.getByText('view state: ready', { exact: true })).toBeVisible()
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
  await render(<ViewProbe links={['/invoices/show/42']} />, { wrapper: Provider })
  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Go to /invoices/show/42' }))

  await expect.element(page.getByText('Northwind', { exact: true })).not.toBeInTheDocument()
  await expect.element(page.getByText('view state: ready', { exact: true })).toBeVisible()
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
  await render(<ViewProbe />, { wrapper: Provider })

  await moveClock(499)
  expect(page.getByText('view slow: no', { exact: true }).query()).not.toBeNull()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('view slow: yes', { exact: true })).toBeVisible()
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
  await render(<ViewProbe links={['/customers/index']} />, { wrapper: Provider })
  vi.advanceTimersByTime(3000)
  vi.useRealTimers()
  await expect.element(page.getByText('view slow: yes', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))

  await expect.poll(() => server.requestsForUrl('/backlit/views/customers/index').length).toBe(1)
  await expect.element(page.getByText('view slow: no', { exact: true })).toBeVisible()
})
