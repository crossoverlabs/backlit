import { expect, test } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import {
  createMemoryRouter,
  E_MISSING_DATA_PROVIDER,
  useIsBacklitBusy,
  useManifest,
  useRefresh,
  useRouter,
  useView,
  useViewAddress,
  useZone,
  type RouterAdapterContract,
} from '../../src/main.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import {
  createManifestResponse,
  createTestServer,
  errorResponse,
  noteBlock,
  successResponse,
  zoneNode,
} from '../helpers/test_server.ts'

test('useIsBacklitBusy gives false when no request or navigation is pending', async () => {
  const server = createTestServer({ '/backlit/manifest': createManifestResponse() })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/index',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useIsBacklitBusy(), { wrapper: Provider })

  expect(result.current).toBe(false)
})

test('useIsBacklitBusy gives true while the manifest loads', async () => {
  const server = createTestServer({ '/backlit/manifest': createManifestResponse() })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/index',
    fetch: server.fetch,
  })

  const { result } = await renderHook(
    () => {
      useManifest()
      return useIsBacklitBusy()
    },
    { wrapper: Provider }
  )

  await expect.poll(() => result.current).toBe(true)
})

test('useIsBacklitBusy gives false after the manifest finishes loading', async () => {
  const server = createTestServer({ '/backlit/manifest': createManifestResponse() })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/index',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => {
      useManifest()
      return useIsBacklitBusy()
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current).toBe(true)

  server.sendNextResponse('/backlit/manifest')

  await expect.poll(() => result.current).toBe(false)
})

test('useIsBacklitBusy gives true while a view loads', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  server.delayResponses('/backlit/views/invoices/show/42')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })

  const { result } = await renderHook(
    () => {
      useView(useViewAddress())
      return useIsBacklitBusy()
    },
    { wrapper: Provider }
  )

  await expect.poll(() => result.current).toBe(true)
})

test('useIsBacklitBusy gives false after a view finishes loading', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  server.delayResponses('/backlit/views/invoices/show/42')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      isBusy: useIsBacklitBusy(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.isBusy).toBe(true)

  server.sendNextResponse('/backlit/views/invoices/show/42')

  await expect.poll(() => result.current.view.content).toEqual([noteBlock('Invoice 42')])
  await expect.poll(() => result.current.isBusy).toBe(false)
})

test('useIsBacklitBusy gives false after a view request fails', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': errorResponse(500, 'Server error'),
  })
  server.delayResponses('/backlit/views/invoices/show/42')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      isBusy: useIsBacklitBusy(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.isBusy).toBe(true)

  server.sendNextResponse('/backlit/views/invoices/show/42')

  await expect.poll(() => result.current.view.state).toBe('error')
  await expect.poll(() => result.current.isBusy).toBe(false)
})

test('useIsBacklitBusy gives true while a zone refreshes', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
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
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
      isBusy: useIsBacklitBusy(),
    }),
    { wrapper: Provider }
  )
  expect(result.current.isBusy).toBe(false)

  server.delayResponses('/backlit/zones/invoices/payments/42')
  void result.current.refresh({ zones: ['payments'] })

  await expect.poll(() => result.current.isBusy).toBe(true)
})

test('useIsBacklitBusy gives false after a zone refresh finishes', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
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
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
      isBusy: useIsBacklitBusy(),
    }),
    { wrapper: Provider }
  )
  server.delayResponses('/backlit/zones/invoices/payments/42')
  void result.current.refresh({ zones: ['payments'] })
  await expect.poll(() => result.current.isBusy).toBe(true)

  server.sendNextResponse('/backlit/zones/invoices/payments/42')

  await expect.poll(() => result.current.payments.content).toEqual([noteBlock('Paid $100')])
  await expect.poll(() => result.current.isBusy).toBe(false)
})

test('useIsBacklitBusy gives true while a router navigation is pending', async () => {
  let isNavigationPending = false
  const readNavigationPendingState = () => isNavigationPending
  const router: RouterAdapterContract = {
    ...createMemoryRouter('/invoices/index'),
    usePending: readNavigationPendingState,
  }
  const server = createTestServer({})
  const { Provider } = createDataTestProvider({ fetch: server.fetch, router })
  const { result, rerender } = await renderHook(() => useIsBacklitBusy(), { wrapper: Provider })
  expect(result.current).toBe(false)

  isNavigationPending = true
  await rerender()

  expect(result.current).toBe(true)
})

test('useIsBacklitBusy gives false after a router navigation completes', async () => {
  let isNavigationPending = true
  const readNavigationPendingState = () => isNavigationPending
  const router: RouterAdapterContract = {
    ...createMemoryRouter('/invoices/index'),
    usePending: readNavigationPendingState,
  }
  const server = createTestServer({})
  const { Provider } = createDataTestProvider({ fetch: server.fetch, router })
  const { result, rerender } = await renderHook(() => useIsBacklitBusy(), { wrapper: Provider })
  expect(result.current).toBe(true)

  isNavigationPending = false
  await rerender()

  expect(result.current).toBe(false)
})

test('useIsBacklitBusy stays true while a view request is still running after a router navigation completes', async () => {
  let isNavigationPending = false
  const readNavigationPendingState = () => isNavigationPending
  const router: RouterAdapterContract = {
    ...createMemoryRouter('/invoices/show/42'),
    usePending: readNavigationPendingState,
  }
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({ fetch: server.fetch, router })
  const { result, rerender } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
      isBusy: useIsBacklitBusy(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.content).toEqual([noteBlock('Invoice 42')])
  isNavigationPending = true
  await rerender()
  expect(result.current.isBusy).toBe(true)

  server.delayResponses('/backlit/views/customers/index')
  result.current.navigate('/customers/index')
  isNavigationPending = false
  await rerender()
  await expect.poll(() => server.requestsForUrl('/backlit/views/customers/index').length).toBe(1)

  expect(result.current.isBusy).toBe(true)
})

test('useIsBacklitBusy gives false after the navigated view finishes loading', async () => {
  let isNavigationPending = false
  const readNavigationPendingState = () => isNavigationPending
  const router: RouterAdapterContract = {
    ...createMemoryRouter('/invoices/show/42'),
    usePending: readNavigationPendingState,
  }
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({ fetch: server.fetch, router })
  const { result, rerender } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
      isBusy: useIsBacklitBusy(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.content).toEqual([noteBlock('Invoice 42')])
  isNavigationPending = true
  await rerender()
  server.delayResponses('/backlit/views/customers/index')
  result.current.navigate('/customers/index')
  isNavigationPending = false
  await rerender()
  await expect.poll(() => server.requestsForUrl('/backlit/views/customers/index').length).toBe(1)

  server.sendNextResponse('/backlit/views/customers/index')

  await expect.poll(() => result.current.view.content).toEqual([noteBlock('Northwind')])
  await expect.poll(() => result.current.isBusy).toBe(false)
})

test('useIsBacklitBusy outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useIsBacklitBusy())

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
