import type { Slot } from '@usebacklit/protocol'
import { expect, onTestFinished, test, vi } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import {
  E_MISSING_DATA_PROVIDER,
  useRefresh,
  useRouter,
  useView,
  useViewAddress,
  useZone,
  useZoneRequestStatus,
} from '../../src/main.ts'
import { moveClock } from '../helpers/clock.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import {
  createManifestResponse,
  createTestServer,
  errorResponse,
  noteBlock,
  successResponse,
  zoneNode,
} from '../helpers/test_server.ts'

test('useZoneRequestStatus reports no failures or slow requests when every zone is ready', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })

  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(paymentsZone)
      return { view, status: useZoneRequestStatus(view.content) }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')

  expect(result.current.status.failedZoneIds).toEqual([])
  expect(result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus reports a failed direct zone', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
    '/backlit/zones/invoices/payments/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(paymentsZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')

  await result.current.refresh({ zones: ['payments'] })

  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['payments'])
})

test('useZoneRequestStatus reports both a failed parent zone and a failed nested zone', async () => {
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0'), activityZone],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
    '/backlit/zones/invoices/payments/42': errorResponse(500),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(paymentsZone)
      useZone(activityZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  await result.current.refresh({ zones: ['payments'] })
  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['payments'])

  await result.current.refresh({ zones: ['activity'] })

  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['payments', 'activity'])
})

test('useZoneRequestStatus finds a failed zone nested inside a block slot', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      { kind: 'card', slots: { content: [paymentsZone] } } as unknown as Slot[number],
    ]),
    '/backlit/zones/invoices/payments/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(paymentsZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')

  await result.current.refresh({ zones: ['payments'] })

  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['payments'])
})

test('useZoneRequestStatus lists a failed zone once when its ID appears in more than one slot', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      { kind: 'card', slots: { content: [paymentsZone] } } as unknown as Slot[number],
      { kind: 'card', slots: { content: [paymentsZone] } } as unknown as Slot[number],
    ]),
    '/backlit/zones/invoices/payments/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(paymentsZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')

  await result.current.refresh({ zones: ['payments'] })

  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['payments'])
})

test('useZoneRequestStatus omits a failed zone ID during a retry', async () => {
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([activityZone]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(activityZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  await result.current.refresh({ zones: ['activity'] })
  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['activity'])

  server.setResponse(
    '/backlit/zones/invoices/activity/42',
    successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v2')],
      }),
    ])
  )
  server.delayResponses('/backlit/zones/invoices/activity/42')
  void result.current.refresh({ zones: ['activity'] })

  await expect.poll(() => result.current.status.failedZoneIds).toEqual([])
})

test('useZoneRequestStatus omits the zone ID after a successful retry', async () => {
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([activityZone]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      const activity = useZone(activityZone)
      return { view, activity, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  await result.current.refresh({ zones: ['activity'] })
  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['activity'])

  server.setResponse(
    '/backlit/zones/invoices/activity/42',
    successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v2')],
      }),
    ])
  )
  await result.current.refresh({ zones: ['activity'] })

  await expect.poll(() => result.current.activity.content).toEqual([noteBlock('Activity v2')])
  expect(result.current.status.failedZoneIds).toEqual([])
})

test('useZoneRequestStatus reports a failed nested zone added when its parent zone refreshes', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100'), activityZone],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      const payments = useZone(paymentsZone)
      useZone(activityZone)
      return { view, payments, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  await result.current.refresh({ zones: ['payments'] })
  await expect
    .poll(() => result.current.payments.content)
    .toEqual([noteBlock('Paid $100'), activityZone])

  await result.current.refresh({ zones: ['activity'] })

  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['activity'])
})

test('useZoneRequestStatus stops reporting a failed nested zone removed when its parent zone refreshes', async () => {
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0'), activityZone],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100')],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      const payments = useZone(paymentsZone)
      useZone(activityZone)
      return { view, payments, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  await result.current.refresh({ zones: ['activity'] })
  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['activity'])

  await result.current.refresh({ zones: ['payments'] })

  await expect.poll(() => result.current.payments.content).toEqual([noteBlock('Paid $100')])
  await expect.poll(() => result.current.status.failedZoneIds).toEqual([])
})

test('useZoneRequestStatus ignores a failed zone outside its content tree', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Customer activity')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
    '/backlit/views/customers/index': successResponse([activityZone]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      const customers = useView({ resource: 'customers', view: 'index' })
      useZone(paymentsZone)
      const activity = useZone(activityZone)
      return {
        view,
        customers,
        activity,
        status: useZoneRequestStatus(view.content),
        refresh: useRefresh(),
      }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  await expect.poll(() => result.current.customers.state).toBe('ready')

  await result.current.refresh({ zones: ['activity'] })

  await expect.poll(() => result.current.activity.state).toBe('error')
  expect(result.current.status.failedZoneIds).toEqual([])
})

test('useZoneRequestStatus ignores a slow zone outside its content tree', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Customer activity')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
    '/backlit/views/customers/index': successResponse([activityZone]),
    '/backlit/zones/invoices/activity/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Customer activity v2')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      const customers = useView({ resource: 'customers', view: 'index' })
      useZone(paymentsZone)
      const activity = useZone(activityZone)
      return {
        view,
        customers,
        activity,
        status: useZoneRequestStatus(view.content),
        refresh: useRefresh(),
      }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  await expect.poll(() => result.current.customers.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  await moveClock(1000)
  vi.useRealTimers()

  await expect.poll(() => result.current.activity.slow).toBe(true)
  expect(result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus marks a zone as slow at 3000 ms but not at 2999 ms', async () => {
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([activityZone]),
    '/backlit/zones/invoices/activity/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v2')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(activityZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)

  await moveClock(2999)
  expect(result.current.status.hasSlowZone).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)
})

test('useZoneRequestStatus clears hasSlowZone when a slow zone succeeds', async () => {
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([activityZone]),
    '/backlit/zones/invoices/activity/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v2')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      const activity = useZone(activityZone)
      return { view, activity, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)

  server.sendNextResponse('/backlit/zones/invoices/activity/42')

  await expect.poll(() => result.current.activity.content).toEqual([noteBlock('Activity v2')])
  await expect.poll(() => result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus clears hasSlowZone when a slow zone fails', async () => {
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([activityZone]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(activityZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)

  server.sendNextResponse('/backlit/zones/invoices/activity/42')

  await expect.poll(() => result.current.status.hasSlowZone).toBe(false)
  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['activity'])
})

test('useZoneRequestStatus times the oldest active zone request even when it appears later in the tree', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone, activityZone]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100')],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v2')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 2000,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(paymentsZone)
      useZone(activityZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  await moveClock(600)
  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)

  await moveClock(1399)
  expect(result.current.status.hasSlowZone).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)
})

test('the slow flag clears when the slow zone finishes while a newer zone is still below the threshold', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone, activityZone]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100')],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v2')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 2000,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(paymentsZone)
      useZone(activityZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  await moveClock(600)
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  await moveClock(1400)
  expect(result.current.status.hasSlowZone).toBe(true)

  server.sendNextResponse('/backlit/zones/invoices/payments/42')
  await moveClock(0)
  vi.useRealTimers()

  await expect.poll(() => result.current.status.hasSlowZone).toBe(false)
})

test('a newer zone reaches the slow threshold on its own schedule after an earlier slow zone finishes', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone, activityZone]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100')],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v2')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 2000,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(paymentsZone)
      useZone(activityZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  await moveClock(600)
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  await moveClock(1400)
  server.sendNextResponse('/backlit/zones/invoices/payments/42')
  await moveClock(0)

  await moveClock(599)
  expect(result.current.status.hasSlowZone).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)
})

test('the slow flag stays set when another zone is already slow', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone, activityZone]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100')],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v2')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      const payments = useZone(paymentsZone)
      useZone(activityZone)
      return { view, payments, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  await moveClock(200)
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  await moveClock(1100)
  expect(result.current.status.hasSlowZone).toBe(true)

  server.sendNextResponse('/backlit/zones/invoices/payments/42')
  await moveClock(0)
  vi.useRealTimers()

  await expect.poll(() => result.current.payments.content).toEqual([noteBlock('Paid $100')])
  expect(result.current.status.hasSlowZone).toBe(true)
})

test('a second refresh of the same zone restarts the timer after aborting the first', async () => {
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([activityZone]),
    '/backlit/zones/invoices/activity/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v2')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 2000,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(activityZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  await moveClock(800)
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)

  await moveClock(1999)
  expect(result.current.status.hasSlowZone).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)
})

test('useZoneRequestStatus clears hasSlowZone when a parent zone refresh removes a slow nested zone', async () => {
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0'), activityZone],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100')],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v2')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      const payments = useZone(paymentsZone)
      useZone(activityZone)
      return { view, payments, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  await moveClock(1000)
  vi.useRealTimers()
  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)

  server.sendNextResponse('/backlit/zones/invoices/payments/42')

  await expect.poll(() => result.current.payments.content).toEqual([noteBlock('Paid $100')])
  await expect.poll(() => result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus clears hasSlowZone when navigating away from a view whose zone is already slow', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100')],
      }),
    ]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(paymentsZone)
      return {
        view,
        status: useZoneRequestStatus(view.content),
        refresh: useRefresh(),
        navigate: useRouter().useNavigate(),
      }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)

  result.current.navigate('/customers/index')
  await expect.poll(() => result.current.view.content).toEqual([noteBlock('Northwind')])

  await expect.poll(() => result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus reports a slow request when the new content includes an already slow zone', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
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
    slowAfterMilliseconds: 1000,
  })
  const { result, rerender } = await renderHook(
    (props?: { shouldIncludeContent: boolean }) => {
      const shouldIncludeContent = props?.shouldIncludeContent ?? false
      const view = useView(useViewAddress())
      const payments = useZone(paymentsZone)
      return {
        view,
        payments,
        status: useZoneRequestStatus(shouldIncludeContent ? view.content : []),
        refresh: useRefresh(),
      }
    },
    { initialProps: { shouldIncludeContent: false }, wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  await moveClock(1000)
  expect(result.current.payments.slow).toBe(true)
  expect(result.current.status.hasSlowZone).toBe(false)

  await rerender({ shouldIncludeContent: true })
  await moveClock(0)
  vi.useRealTimers()

  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)
})

test('useZoneRequestStatus cancels a pending slow timer when navigating to another view', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100')],
      }),
    ]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(paymentsZone)
      return {
        view,
        status: useZoneRequestStatus(view.content),
        refresh: useRefresh(),
        navigate: useRouter().useNavigate(),
      }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  result.current.navigate('/customers/index')
  await moveClock(0)
  expect(result.current.view.content).toEqual([noteBlock('Northwind')])

  await moveClock(1500)
  vi.useRealTimers()

  await expect.poll(() => result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus unsubscribes from zones of an earlier view after navigating away', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100')],
      }),
    ]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
  })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useView({ resource: 'invoices', view: 'show', args: ['42'] })
      const payments = useZone(paymentsZone)
      return {
        view,
        payments,
        status: useZoneRequestStatus(view.content),
        refresh: useRefresh(),
        navigate: useRouter().useNavigate(),
      }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')

  result.current.navigate('/customers/index')
  await expect.poll(() => result.current.view.content).toEqual([noteBlock('Northwind')])
  server.delayResponses('/backlit/zones/invoices/payments/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  await moveClock(1000)
  vi.useRealTimers()

  await expect.poll(() => result.current.payments.slow).toBe(true)
  expect(result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus preserves the result and failedZoneIds references across rerenders when no zone has failed', async () => {
  let renderCount = 0
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([activityZone]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result, rerender } = await renderHook(
    () => {
      renderCount += 1
      const view = useView(useViewAddress())
      useZone(activityZone)
      return { view, status: useZoneRequestStatus(view.content) }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  const before = result.current.status
  const renderCountBefore = renderCount

  await rerender()

  expect(renderCount).toBeGreaterThan(renderCountBefore)
  expect(result.current.status).toBe(before)
  expect(result.current.status.failedZoneIds).toBe(before.failedZoneIds)
})

test('useZoneRequestStatus preserves the result and failedZoneIds references across rerenders while a zone stays failed', async () => {
  let renderCount = 0
  const activityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity v1')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([activityZone]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  const { result, rerender } = await renderHook(
    () => {
      renderCount += 1
      const view = useView(useViewAddress())
      useZone(activityZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  await result.current.refresh({ zones: ['activity'] })
  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['activity'])
  const before = result.current.status
  const renderCountBefore = renderCount

  await rerender()

  expect(renderCount).toBeGreaterThan(renderCountBefore)
  expect(result.current.status).toBe(before)
  expect(result.current.status.failedZoneIds).toBe(before.failedZoneIds)
})

test('useZoneRequestStatus outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useZoneRequestStatus([]))

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
