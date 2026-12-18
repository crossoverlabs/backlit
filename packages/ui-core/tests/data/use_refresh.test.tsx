import { expect, test } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import {
  E_MISSING_DATA_PROVIDER,
  useManifest,
  useRefresh,
  useView,
  useZone,
} from '../../src/main.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import {
  createManifestResponse,
  createTestServer,
  noteBlock,
  successResponse,
  zoneNode,
} from '../helpers/test_server.ts'

test('refresh with no target reloads every view on the page and leaves the manifest alone', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({ title: 'Acme admin' }),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      manifest: useManifest(),
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      customers: useView({ resource: 'customers', view: 'index' }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.content).toEqual([noteBlock('Invoice 42')])
  await expect.poll(() => result.current.customers.content).toEqual([noteBlock('Northwind')])
  await expect.poll(() => result.current.manifest.manifest?.title).toBe('Acme admin')
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )
  server.setResponse('/backlit/views/customers/index', successResponse([noteBlock('Northwind v2')]))

  await result.current.refresh()

  await expect.poll(() => result.current.invoice.content).toEqual([noteBlock('Invoice 42 v2')])
  await expect.poll(() => result.current.customers.content).toEqual([noteBlock('Northwind v2')])
  expect(server.requestsForUrl('/backlit/manifest')).toHaveLength(1)
})

test('refresh with zones reloads only the zones with those IDs', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const totalsZone = zoneNode({
    id: 'totals',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Total $50')],
  })
  const notesZone = zoneNode({
    id: 'notes',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Note v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      noteBlock('Invoice 42'),
      paymentsZone,
      totalsZone,
      notesZone,
    ]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100')],
      }),
    ]),
    '/backlit/zones/invoices/totals/42': successResponse([
      zoneNode({
        id: 'totals',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Total $150')],
      }),
    ]),
    '/backlit/zones/invoices/notes/42': successResponse([
      zoneNode({
        id: 'notes',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Note v2')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      payments: useZone(paymentsZone),
      totals: useZone(totalsZone),
      notes: useZone(notesZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.state).toBe('ready')
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )

  await result.current.refresh({ zones: ['payments', 'totals'] })

  await expect.poll(() => result.current.payments.content).toEqual([noteBlock('Paid $100')])
  await expect.poll(() => result.current.totals.content).toEqual([noteBlock('Total $150')])
  expect(result.current.notes.content).toEqual([noteBlock('Note v1')])
  expect(result.current.invoice.content).toEqual([
    noteBlock('Invoice 42'),
    paymentsZone,
    totalsZone,
    notesZone,
  ])
  expect(server.requestsForUrl('/backlit/views/invoices/show/42')).toHaveLength(1)
  expect(server.requestsForUrl('/backlit/zones/invoices/notes/42')).toEqual([])
})

test('refresh with an empty zones list sends no requests and resolves', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42'), paymentsZone]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.state).toBe('ready')

  await result.current.refresh({ zones: [] })

  expect(server.requestsForUrl('/backlit/views/invoices/show/42')).toHaveLength(1)
  expect(server.requestsForUrl('/backlit/zones/invoices/payments/42')).toEqual([])
})

test('refresh with a view address reloads only that view', async () => {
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
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      customers: useView({ resource: 'customers', view: 'index' }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.content).toEqual([noteBlock('Invoice 42')])
  await expect.poll(() => result.current.customers.content).toEqual([noteBlock('Northwind')])
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )
  server.setResponse('/backlit/views/customers/index', successResponse([noteBlock('Northwind v2')]))

  await result.current.refresh({ resource: 'customers', view: 'index' })

  await expect.poll(() => result.current.customers.content).toEqual([noteBlock('Northwind v2')])
  expect(result.current.invoice.content).toEqual([noteBlock('Invoice 42')])
  expect(server.requestsForUrl('/backlit/views/invoices/show/42')).toHaveLength(1)
})

test('refresh with a view address matches its args exactly', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/invoices/show/99': successResponse([noteBlock('Invoice 99')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      invoice42: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      invoice99: useView({ resource: 'invoices', view: 'show', args: ['99'] }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice42.content).toEqual([noteBlock('Invoice 42')])
  await expect.poll(() => result.current.invoice99.content).toEqual([noteBlock('Invoice 99')])
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )
  server.setResponse(
    '/backlit/views/invoices/show/99',
    successResponse([noteBlock('Invoice 99 v2')])
  )

  await result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })

  await expect.poll(() => result.current.invoice42.content).toEqual([noteBlock('Invoice 42 v2')])
  expect(result.current.invoice99.content).toEqual([noteBlock('Invoice 99')])
  expect(server.requestsForUrl('/backlit/views/invoices/show/99')).toHaveLength(1)
})

test('refresh with a view address matches its args exactly and skips views with longer args', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/invoices/show/42/notes': successResponse([noteBlock('Invoice 42 notes')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      invoiceNotes: useView({ resource: 'invoices', view: 'show', args: ['42', 'notes'] }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.content).toEqual([noteBlock('Invoice 42')])
  await expect
    .poll(() => result.current.invoiceNotes.content)
    .toEqual([noteBlock('Invoice 42 notes')])
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )
  server.setResponse(
    '/backlit/views/invoices/show/42/notes',
    successResponse([noteBlock('Invoice 42 notes v2')])
  )

  await result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })

  await expect.poll(() => result.current.invoice.content).toEqual([noteBlock('Invoice 42 v2')])
  expect(result.current.invoiceNotes.content).toEqual([noteBlock('Invoice 42 notes')])
  expect(server.requestsForUrl('/backlit/views/invoices/show/42/notes')).toHaveLength(1)
})

test('refresh with args [] reloads a view mounted without args', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/customers/index',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      customers: useView({ resource: 'customers', view: 'index' }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.customers.content).toEqual([noteBlock('Northwind')])
  server.setResponse('/backlit/views/customers/index', successResponse([noteBlock('Northwind v2')]))

  await result.current.refresh({ resource: 'customers', view: 'index', args: [] })

  await expect.poll(() => result.current.customers.content).toEqual([noteBlock('Northwind v2')])
})

test('the promise of refresh with no target resolves only after every view on the page has come', async () => {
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
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      customers: useView({ resource: 'customers', view: 'index' }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.content).toEqual([noteBlock('Invoice 42')])
  await expect.poll(() => result.current.customers.content).toEqual([noteBlock('Northwind')])
  server.delayResponses('/backlit/views/invoices/show/42')
  server.delayResponses('/backlit/views/customers/index')
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )
  server.setResponse('/backlit/views/customers/index', successResponse([noteBlock('Northwind v2')]))

  let isRefreshDone = false
  const refreshPromise = result.current.refresh().then(() => {
    isRefreshDone = true
  })
  await expect.poll(() => server.requestsForUrl('/backlit/views/invoices/show/42').length).toBe(2)
  await expect.poll(() => server.requestsForUrl('/backlit/views/customers/index').length).toBe(2)

  server.sendNextResponse('/backlit/views/invoices/show/42')
  await expect.poll(() => result.current.invoice.content).toEqual([noteBlock('Invoice 42 v2')])
  expect(isRefreshDone).toBe(false)

  server.sendNextResponse('/backlit/views/customers/index')
  await refreshPromise
  expect(isRefreshDone).toBe(true)
  await expect.poll(() => result.current.customers.content).toEqual([noteBlock('Northwind v2')])
})

test('the promise of refresh resolves only after the reloaded view content has come', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.content).toEqual([noteBlock('Invoice 42')])
  server.delayResponses('/backlit/views/invoices/show/42')
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )

  let isRefreshDone = false
  const refreshPromise = result.current
    .refresh({ resource: 'invoices', view: 'show', args: ['42'] })
    .then(() => {
      isRefreshDone = true
    })

  await expect.poll(() => result.current.invoice.state).toBe('refreshing')
  expect(isRefreshDone).toBe(false)
  expect(result.current.invoice.content).toEqual([noteBlock('Invoice 42')])

  server.sendNextResponse('/backlit/views/invoices/show/42')

  await refreshPromise
  expect(isRefreshDone).toBe(true)
  await expect.poll(() => result.current.invoice.content).toEqual([noteBlock('Invoice 42 v2')])
})

test('the promise of refresh resolves only after every requested zone has come', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const totalsZone = zoneNode({
    id: 'totals',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Total $50')],
  })
  const server = createTestServer({
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100')],
      }),
    ]),
    '/backlit/zones/invoices/totals/42': successResponse([
      zoneNode({
        id: 'totals',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Total $150')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      totals: useZone(totalsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/totals/42')

  let isRefreshDone = false
  const refreshPromise = result.current.refresh({ zones: ['payments', 'totals'] }).then(() => {
    isRefreshDone = true
  })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)
  await expect.poll(() => server.requestsForUrl('/backlit/zones/invoices/totals/42').length).toBe(1)

  server.sendNextResponse('/backlit/zones/invoices/payments/42')
  await expect.poll(() => result.current.payments.content).toEqual([noteBlock('Paid $100')])
  expect(isRefreshDone).toBe(false)

  server.sendNextResponse('/backlit/zones/invoices/totals/42')
  await refreshPromise
  expect(isRefreshDone).toBe(true)
  await expect.poll(() => result.current.totals.content).toEqual([noteBlock('Total $150')])
})

test('a second refresh of a view aborts the first request', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.content).toEqual([noteBlock('Invoice 42')])
  server.delayResponses('/backlit/views/invoices/show/42')
  void result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })
  await expect.poll(() => server.requestsForUrl('/backlit/views/invoices/show/42').length).toBe(2)

  void result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })
  await expect.poll(() => server.requestsForUrl('/backlit/views/invoices/show/42').length).toBe(3)

  expect(
    server
      .requestsForUrl('/backlit/views/invoices/show/42')
      .map((request) => request.signal?.aborted)
  ).toEqual([false, true, false])
})

test('a second refresh of a view shows the second response', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.content).toEqual([noteBlock('Invoice 42')])
  server.delayResponses('/backlit/views/invoices/show/42')
  server.setResponse('/backlit/views/invoices/show/42', successResponse([noteBlock('Invoice v2')]))
  void result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })
  await expect.poll(() => server.requestsForUrl('/backlit/views/invoices/show/42').length).toBe(2)
  server.setResponse('/backlit/views/invoices/show/42', successResponse([noteBlock('Invoice v3')]))

  const secondRefresh = result.current.refresh({
    resource: 'invoices',
    view: 'show',
    args: ['42'],
  })
  await expect.poll(() => server.requestsForUrl('/backlit/views/invoices/show/42').length).toBe(3)
  server.sendNextResponse('/backlit/views/invoices/show/42')

  await secondRefresh
  await expect.poll(() => result.current.invoice.content).toEqual([noteBlock('Invoice v3')])
})

test('a refresh of a view by address aborts the running request of a zone inside it', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42'), paymentsZone]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  void result.current.refresh({ zones: ['payments'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)

  void result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })

  await expect
    .poll(() =>
      server
        .requestsForUrl('/backlit/zones/invoices/payments/42')
        .map((request) => request.signal?.aborted)
    )
    .toEqual([true])
})

test('useRefresh outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useRefresh())

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
