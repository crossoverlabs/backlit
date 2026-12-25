import type { EmbedNode, Slot, ZoneNode } from '@usebacklit/protocol'
import { http, HttpResponse } from 'msw'
import { expect, onTestFinished } from 'vitest'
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
import {
  appManifest,
  BACKLIT_MEDIA_TYPE,
  errorResponse,
  successResponse,
} from '../fixtures/responses.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { test } from '../helpers/test.ts'

test('useIsBacklitBusy gives false when no request or navigation is pending', async () => {
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/index' })

  const { result } = await renderHook(() => useIsBacklitBusy(), { wrapper: Provider })

  expect(result.current).toBe(false)
})

test('useIsBacklitBusy gives true while the manifest loads', async ({ worker }) => {
  const pendingManifest = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', async () => {
      await pendingManifest.promise
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  onTestFinished(() => {
    pendingManifest.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/index' })

  const { result } = await renderHook(
    () => {
      useManifest()
      return useIsBacklitBusy()
    },
    { wrapper: Provider }
  )

  await expect.poll(() => result.current).toBe(true)
})

test('useIsBacklitBusy gives false after the manifest finishes loading', async ({ worker }) => {
  const pendingManifest = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', async () => {
      await pendingManifest.promise
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  onTestFinished(() => {
    pendingManifest.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/index' })
  const { result } = await renderHook(
    () => {
      useManifest()
      return useIsBacklitBusy()
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current).toBe(true)

  pendingManifest.resolve(undefined)

  await expect.poll(() => result.current).toBe(false)
})

test('useIsBacklitBusy gives true while a view loads', async ({ worker }) => {
  const pendingView = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingView.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(
    () => {
      useView(useViewAddress())
      return useIsBacklitBusy()
    },
    { wrapper: Provider }
  )

  await expect.poll(() => result.current).toBe(true)
})

test('useIsBacklitBusy gives false after a view finishes loading', async ({ worker }) => {
  const pendingView = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingView.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      isBusy: useIsBacklitBusy(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.isBusy).toBe(true)

  pendingView.resolve(undefined)

  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])
  await expect.poll(() => result.current.isBusy).toBe(false)
})

test('useIsBacklitBusy gives false after a view request fails', async ({ worker }) => {
  const pendingView = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingView.promise
      return HttpResponse.json(
        { ...errorResponse, status: 500, message: 'Server error' },
        { status: 500, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingView.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      isBusy: useIsBacklitBusy(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.isBusy).toBe(true)

  pendingView.resolve(undefined)

  await expect.poll(() => result.current.view.state).toBe('error')
  await expect.poll(() => result.current.isBusy).toBe(false)
})

test('useIsBacklitBusy gives true while a zone refreshes', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const paymentsEmbed: EmbedNode = { kind: 'embed', id: 'payments', zone: paymentsZone }
  const pendingZone = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingZone.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingZone.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsEmbed),
      refresh: useRefresh(),
      isBusy: useIsBacklitBusy(),
    }),
    { wrapper: Provider }
  )
  expect(result.current.isBusy).toBe(false)

  void result.current.refresh({ zoneId: result.current.payments.id })

  await expect.poll(() => result.current.isBusy).toBe(true)
})

test('useIsBacklitBusy gives false after a zone refresh finishes', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const paymentsEmbed: EmbedNode = { kind: 'embed', id: 'payments', zone: paymentsZone }
  const pendingZone = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingZone.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingZone.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsEmbed),
      refresh: useRefresh(),
      isBusy: useIsBacklitBusy(),
    }),
    { wrapper: Provider }
  )
  void result.current.refresh({ zoneId: result.current.payments.id })
  await expect.poll(() => result.current.isBusy).toBe(true)

  pendingZone.resolve(undefined)

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  await expect.poll(() => result.current.isBusy).toBe(false)
})

test('useIsBacklitBusy gives true while a router navigation is pending', async () => {
  let isNavigationPending = false
  const readNavigationPendingState = () => isNavigationPending
  const router: RouterAdapterContract = {
    ...createMemoryRouter('/invoices/index'),
    useIsNavigating: readNavigationPendingState,
  }
  const { Provider } = createDataTestProvider({ router })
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
    useIsNavigating: readNavigationPendingState,
  }
  const { Provider } = createDataTestProvider({ router })
  const { result, rerender } = await renderHook(() => useIsBacklitBusy(), { wrapper: Provider })
  expect(result.current).toBe(true)

  isNavigationPending = false
  await rerender()

  expect(result.current).toBe(false)
})

test('useIsBacklitBusy stays true while a view request is still running after a router navigation completes', async ({
  worker,
}) => {
  let isNavigationPending = false
  const readNavigationPendingState = () => isNavigationPending
  const router: RouterAdapterContract = {
    ...createMemoryRouter('/invoices/show/42'),
    useIsNavigating: readNavigationPendingState,
  }
  const pendingCustomers = Promise.withResolvers<undefined>()
  let customersRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/customers/index', async () => {
      customersRequestCount += 1
      await pendingCustomers.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingCustomers.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ router })
  const { result, rerender } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
      isBusy: useIsBacklitBusy(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])
  isNavigationPending = true
  await rerender()
  expect(result.current.isBusy).toBe(true)

  result.current.navigate('/customers/index')
  isNavigationPending = false
  await rerender()
  await expect.poll(() => customersRequestCount).toBe(1)

  expect(result.current.isBusy).toBe(true)
})

test('useIsBacklitBusy gives false after the navigated view finishes loading', async ({
  worker,
}) => {
  let isNavigationPending = false
  const readNavigationPendingState = () => isNavigationPending
  const router: RouterAdapterContract = {
    ...createMemoryRouter('/invoices/show/42'),
    useIsNavigating: readNavigationPendingState,
  }
  const pendingCustomers = Promise.withResolvers<undefined>()
  let customersRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/customers/index', async () => {
      customersRequestCount += 1
      await pendingCustomers.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingCustomers.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ router })
  const { result, rerender } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
      isBusy: useIsBacklitBusy(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])
  isNavigationPending = true
  await rerender()
  result.current.navigate('/customers/index')
  isNavigationPending = false
  await rerender()
  await expect.poll(() => customersRequestCount).toBe(1)

  pendingCustomers.resolve(undefined)

  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', text: 'Northwind' }])
  await expect.poll(() => result.current.isBusy).toBe(false)
})

test('useIsBacklitBusy outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useIsBacklitBusy())

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
