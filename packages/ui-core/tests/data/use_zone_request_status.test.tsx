import type { Slot, ZoneNode } from '@usebacklit/protocol'
import { http, HttpResponse } from 'msw'
import { expect, onTestFinished, vi } from 'vitest'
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
import {
  appManifest,
  BACKLIT_MEDIA_TYPE,
  errorResponse,
  successResponse,
} from '../fixtures/responses.ts'
import { moveClock } from '../helpers/clock.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { test } from '../helpers/test.ts'

test('useZoneRequestStatus reports no failures or slow requests when every zone is ready', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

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

test('useZoneRequestStatus reports a failed direct zone', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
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

test('useZoneRequestStatus reports both a failed parent zone and a failed nested zone', async ({
  worker,
}) => {
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }, activityZone] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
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

test('useZoneRequestStatus finds a failed zone nested inside a block slot', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'card', slots: { content: [paymentsZone] } }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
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

test('useZoneRequestStatus lists a failed zone once when its ID appears in more than one slot', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            { kind: 'card', slots: { content: [paymentsZone] } },
            { kind: 'card', slots: { content: [paymentsZone] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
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

test('useZoneRequestStatus omits a failed zone ID during a retry', async ({ worker }) => {
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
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

  const pendingRetry = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingRetry.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingRetry.resolve(undefined)
  })
  void result.current.refresh({ zones: ['activity'] })

  await expect.poll(() => result.current.status.failedZoneIds).toEqual([])
})

test('useZoneRequestStatus omits the zone ID after a successful retry', async ({ worker }) => {
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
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

  worker.use(
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  await result.current.refresh({ zones: ['activity'] })

  await expect
    .poll(() => result.current.activity.content)
    .toEqual([{ kind: 'note', text: 'Activity v2' }])
  expect(result.current.status.failedZoneIds).toEqual([])
})

test('useZoneRequestStatus reports a failed nested zone added when its parent zone refreshes', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              ...paymentsZone,
              slots: { content: [{ kind: 'note', text: 'Paid $100' }, activityZone] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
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
    .toEqual([{ kind: 'note', text: 'Paid $100' }, activityZone])

  await result.current.refresh({ zones: ['activity'] })

  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['activity'])
})

test('useZoneRequestStatus stops reporting a failed nested zone removed when its parent zone refreshes', async ({
  worker,
}) => {
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }, activityZone] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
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

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  await expect.poll(() => result.current.status.failedZoneIds).toEqual([])
})

test('useZoneRequestStatus ignores a failed zone outside its content tree', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Customer activity' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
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

test('useZoneRequestStatus ignores a slow zone outside its content tree', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Customer activity' }] as unknown as Slot },
  }
  const pendingActivity = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              ...activityZone,
              slots: { content: [{ kind: 'note', text: 'Customer activity v2' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingActivity.resolve(undefined)
  })

  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  await moveClock(1000)
  vi.useRealTimers()

  await expect.poll(() => result.current.activity.slow).toBe(true)
  expect(result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus marks a zone as slow at 3000 ms but not at 2999 ms', async ({
  worker,
}) => {
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const pendingActivity = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => {
      const view = useView(useViewAddress())
      useZone(activityZone)
      return { view, status: useZoneRequestStatus(view.content), refresh: useRefresh() }
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingActivity.resolve(undefined)
  })

  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)

  await moveClock(2999)
  expect(result.current.status.hasSlowZone).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)
})

test('useZoneRequestStatus clears hasSlowZone when a slow zone succeeds', async ({ worker }) => {
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const pendingActivity = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingActivity.resolve(undefined)
  })
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)

  pendingActivity.resolve(undefined)

  await expect
    .poll(() => result.current.activity.content)
    .toEqual([{ kind: 'note', text: 'Activity v2' }])
  await expect.poll(() => result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus clears hasSlowZone when a slow zone fails', async ({ worker }) => {
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const pendingActivity = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingActivity.resolve(undefined)
  })
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)

  pendingActivity.resolve(undefined)

  await expect.poll(() => result.current.status.hasSlowZone).toBe(false)
  await expect.poll(() => result.current.status.failedZoneIds).toEqual(['activity'])
})

test('useZoneRequestStatus times the oldest active zone request even when it appears later in the tree', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const pendingActivity = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone, activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingPayments.resolve(undefined)
    pendingActivity.resolve(undefined)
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

test('the slow flag clears when the slow zone finishes while a newer zone is still below the threshold', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const pendingActivity = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone, activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingPayments.resolve(undefined)
    pendingActivity.resolve(undefined)
  })

  const paymentsRefresh = result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  await moveClock(600)
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  await moveClock(1400)
  expect(result.current.status.hasSlowZone).toBe(true)

  pendingPayments.resolve(undefined)
  await paymentsRefresh
  await moveClock(0)
  vi.useRealTimers()

  await expect.poll(() => result.current.status.hasSlowZone).toBe(false)
})

test('a newer zone reaches the slow threshold on its own schedule after an earlier slow zone finishes', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const pendingActivity = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone, activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingPayments.resolve(undefined)
    pendingActivity.resolve(undefined)
  })

  const paymentsRefresh = result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  await moveClock(600)
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  await moveClock(1400)
  pendingPayments.resolve(undefined)
  await paymentsRefresh
  await moveClock(0)

  await moveClock(599)
  expect(result.current.status.hasSlowZone).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)
})

test('the slow flag stays set when another zone is already slow', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const pendingActivity = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone, activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingPayments.resolve(undefined)
    pendingActivity.resolve(undefined)
  })

  const paymentsRefresh = result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  await moveClock(200)
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  await moveClock(1100)
  expect(result.current.status.hasSlowZone).toBe(true)

  pendingPayments.resolve(undefined)
  await paymentsRefresh
  await moveClock(0)
  vi.useRealTimers()

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  expect(result.current.status.hasSlowZone).toBe(true)
})

test('a second refresh of the same zone restarts the timer after aborting the first', async ({
  worker,
}) => {
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const pendingActivity = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingActivity.resolve(undefined)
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

test('useZoneRequestStatus clears hasSlowZone when a parent zone refresh removes a slow nested zone', async ({
  worker,
}) => {
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }, activityZone] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const pendingActivity = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingPayments.resolve(undefined)
    pendingActivity.resolve(undefined)
  })

  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  void result.current.refresh({ zones: ['activity'] })
  await moveClock(0)
  await moveClock(1000)
  vi.useRealTimers()
  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)

  pendingPayments.resolve(undefined)

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  await expect.poll(() => result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus clears hasSlowZone when navigating away from a view whose zone is already slow', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingPayments.resolve(undefined)
  })
  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.poll(() => result.current.status.hasSlowZone).toBe(true)

  result.current.navigate('/customers/index')
  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', text: 'Northwind' }])

  await expect.poll(() => result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus reports a slow request when the new content includes an already slow zone', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingPayments.resolve(undefined)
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

test('useZoneRequestStatus cancels a pending slow timer when navigating to another view', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const pendingCustomersFetch = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    slowAfterMilliseconds: 1000,
    fetch: async (input, init) => {
      const response = await globalThis.fetch(input, init)
      if (input === '/backlit/views/customers/index') {
        pendingCustomersFetch.resolve(undefined)
      }
      return response
    },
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingPayments.resolve(undefined)
    pendingCustomersFetch.resolve(undefined)
  })

  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  result.current.navigate('/customers/index')
  await pendingCustomersFetch.promise
  await moveClock(0)
  expect(result.current.view.content).toEqual([{ kind: 'note', text: 'Northwind' }])

  await moveClock(1500)
  vi.useRealTimers()

  await expect.poll(() => result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus unsubscribes from zones of an earlier view after navigating away', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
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
  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', text: 'Northwind' }])
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingPayments.resolve(undefined)
  })

  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)
  await moveClock(1000)
  vi.useRealTimers()

  await expect.poll(() => result.current.payments.slow).toBe(true)
  expect(result.current.status.hasSlowZone).toBe(false)
})

test('useZoneRequestStatus preserves the result and failedZoneIds references across rerenders when no zone has failed', async ({
  worker,
}) => {
  let renderCount = 0
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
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

test('useZoneRequestStatus preserves the result and failedZoneIds references across rerenders while a zone stays failed', async ({
  worker,
}) => {
  let renderCount = 0
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'activity',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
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
