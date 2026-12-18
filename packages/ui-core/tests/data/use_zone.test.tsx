import type { Slot, ZoneNode } from '@usebacklit/protocol'
import { http, HttpResponse } from 'msw'
import { expect, onTestFinished, vi } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import { useRefresh, useView, useViewAddress, useZone } from '../../src/main.ts'
import {
  appManifest,
  BACKLIT_MEDIA_TYPE,
  errorResponse,
  refreshResponse,
  successResponse,
} from '../fixtures/responses.ts'
import { moveClock } from '../helpers/clock.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { test } from '../helpers/test.ts'

test('a zone shows the content that its parent sends inline, with no request of its own', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const requestedPaths: string[] = []
  worker.use(
    http.get('/backlit/manifest', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.all('/backlit/*', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return new HttpResponse(null, { status: 404 })
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      payments: useZone(paymentsZone),
    }),
    { wrapper: Provider }
  )

  await expect.poll(() => result.current.view.state).toBe('ready')
  expect(result.current.payments.content).toEqual([{ kind: 'note', text: 'Paid $0' }])
  expect(result.current.payments.state).toBe('ready')
  expect(requestedPaths).toEqual(['/backlit/manifest', '/backlit/views/invoices/show/42'])
})

test('a refresh of a zone requests "/backlit/zones/invoices/payments/42" with its zone ID', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const receivedZoneIds: (string | null)[] = []
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      receivedZoneIds.push(request.headers.get('x-backlit-zone-id'))
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zones: ['payments'] })

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  expect(receivedZoneIds).toEqual(['payments'])
})

test('a refreshed zone gives the state "refreshing" with its old content while the view stays "ready"', async ({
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
  onTestFinished(() => {
    pendingPayments.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')

  void result.current.refresh({ zones: ['payments'] })

  await expect.poll(() => result.current.payments.state).toBe('refreshing')
  expect(result.current.payments.content).toEqual([{ kind: 'note', text: 'Paid $0' }])
  expect(result.current.view.state).toBe('ready')
})

test('a failed refresh of a zone gives the state "error", and the old content stays', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
        { ...errorResponse, status: 500, message: 'The payments service is down' },
        { status: 500, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zones: ['payments'] })

  await expect.poll(() => result.current.payments.state).toBe('error')
  expect(result.current.payments.error).toEqual({
    status: 500,
    message: 'The payments service is down',
  })
  expect(result.current.payments.content).toEqual([{ kind: 'note', text: 'Paid $0' }])
})

test('a nested zone takes its new content from the response of its parent', async ({ worker }) => {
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
  let activityRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              ...paymentsZone,
              slots: {
                content: [
                  { kind: 'note', text: 'Paid $100' },
                  {
                    ...activityZone,
                    slots: { content: [{ kind: 'note', text: 'Activity from payments' }] },
                  },
                ],
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () => {
      activityRequestCount += 1
      return new HttpResponse(null, { status: 500 })
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      activity: useZone(activityZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zones: ['payments'] })

  await expect
    .poll(() => result.current.activity.content)
    .toEqual([{ kind: 'note', text: 'Activity from payments' }])
  expect(activityRequestCount).toBe(0)
})

test('nested zone first, then parent: the request of the parent aborts the request of the nested zone', async ({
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
    slots: { content: [activityZone] },
  }
  const pendingActivity = Promise.withResolvers<undefined>()
  const pendingPayments = Promise.withResolvers<undefined>()
  const activitySignals: (AbortSignal | null | undefined)[] = []
  let activityRequestCount = 0
  let paymentsRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      paymentsRequestCount += 1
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
      activityRequestCount += 1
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
  onTestFinished(() => {
    pendingActivity.resolve(undefined)
    pendingPayments.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: (input, init) => {
      if (input === '/backlit/zones/invoices/activity/42') {
        activitySignals.push(init?.signal)
      }
      return globalThis.fetch(input, init)
    },
  })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      activity: useZone(activityZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  void result.current.refresh({ zones: ['activity'] })
  await expect.poll(() => activityRequestCount).toBe(1)

  void result.current.refresh({ zones: ['payments'] })

  await expect.poll(() => paymentsRequestCount).toBe(1)
  await expect.poll(() => activitySignals.map((signal) => signal?.aborted)).toEqual([true])
})

test('nested zone first, then parent: the nested zone shows the content of the response of its parent', async ({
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
  const updatedActivityZone: ZoneNode = {
    ...activityZone,
    slots: { content: [{ kind: 'note', text: 'Activity from payments' }] as unknown as Slot },
  }
  const pendingActivity = Promise.withResolvers<undefined>()
  const pendingPayments = Promise.withResolvers<undefined>()
  let activityRequestCount = 0
  let paymentsRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      paymentsRequestCount += 1
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              ...paymentsZone,
              slots: { content: [{ kind: 'note', text: 'Paid $100' }, updatedActivityZone] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      activityRequestCount += 1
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
  onTestFinished(() => {
    pendingActivity.resolve(undefined)
    pendingPayments.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      activity: useZone(activityZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  void result.current.refresh({ zones: ['activity'] })
  await expect.poll(() => activityRequestCount).toBe(1)
  void result.current.refresh({ zones: ['payments'] })
  await expect.poll(() => paymentsRequestCount).toBe(1)

  pendingPayments.resolve(undefined)

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }, updatedActivityZone])
  await expect
    .poll(() => result.current.activity.content)
    .toEqual([{ kind: 'note', text: 'Activity from payments' }])
})

test('parent first, then nested zone: the nested zone keeps the content of its own newer request', async ({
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
  const updatedActivityZone: ZoneNode = {
    ...activityZone,
    slots: { content: [{ kind: 'note', text: 'Activity from payments' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const pendingActivity = Promise.withResolvers<undefined>()
  let paymentsRequestCount = 0
  let activityRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      paymentsRequestCount += 1
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              ...paymentsZone,
              slots: { content: [{ kind: 'note', text: 'Paid $100' }, updatedActivityZone] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      activityRequestCount += 1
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
  onTestFinished(() => {
    pendingPayments.resolve(undefined)
    pendingActivity.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      activity: useZone(activityZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  void result.current.refresh({ zones: ['payments'] })
  await expect.poll(() => paymentsRequestCount).toBe(1)
  void result.current.refresh({ zones: ['activity'] })
  await expect.poll(() => activityRequestCount).toBe(1)
  pendingActivity.resolve(undefined)
  await expect
    .poll(() => result.current.activity.content)
    .toEqual([{ kind: 'note', text: 'Activity v2' }])

  pendingPayments.resolve(undefined)

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }, updatedActivityZone])
  expect(result.current.activity.content).toEqual([{ kind: 'note', text: 'Activity v2' }])
})

test('parent first, then nested zone: a nested zone that is still loading keeps its content when the parent responds', async ({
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
  const updatedActivityZone: ZoneNode = {
    ...activityZone,
    slots: { content: [{ kind: 'note', text: 'Activity from payments' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const pendingActivity = Promise.withResolvers<undefined>()
  let paymentsRequestCount = 0
  let activityRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      paymentsRequestCount += 1
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              ...paymentsZone,
              slots: { content: [{ kind: 'note', text: 'Paid $100' }, updatedActivityZone] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      activityRequestCount += 1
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
  onTestFinished(() => {
    pendingPayments.resolve(undefined)
    pendingActivity.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      activity: useZone(activityZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  void result.current.refresh({ zones: ['payments'] })
  await expect.poll(() => paymentsRequestCount).toBe(1)
  void result.current.refresh({ zones: ['activity'] })
  await expect.poll(() => activityRequestCount).toBe(1)

  pendingPayments.resolve(undefined)

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }, updatedActivityZone])
  expect(result.current.activity.content).toEqual([{ kind: 'note', text: 'Activity v1' }])
  expect(result.current.activity.state).toBe('refreshing')
})

test('a second refresh of the same zone aborts the first request', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const paymentsSignals: (AbortSignal | null | undefined)[] = []
  let paymentsRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      paymentsRequestCount += 1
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
  onTestFinished(() => {
    pendingPayments.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: (input, init) => {
      if (input === '/backlit/zones/invoices/payments/42') {
        paymentsSignals.push(init?.signal)
      }
      return globalThis.fetch(input, init)
    },
  })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  void result.current.refresh({ zones: ['payments'] })
  await expect.poll(() => paymentsRequestCount).toBe(1)

  void result.current.refresh({ zones: ['payments'] })
  await expect.poll(() => paymentsRequestCount).toBe(2)

  expect(paymentsSignals.map((signal) => signal?.aborted)).toEqual([true, false])
})

test('a second refresh of the same zone shows the second response', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const pendingFirstRefresh = Promise.withResolvers<undefined>()
  const pendingSecondRefresh = Promise.withResolvers<undefined>()
  let requestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      requestCount += 1
      await pendingFirstRefresh.promise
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
    pendingFirstRefresh.resolve(undefined)
    pendingSecondRefresh.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  void result.current.refresh({ zones: ['payments'] })
  await expect.poll(() => requestCount).toBe(1)
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      requestCount += 1
      await pendingSecondRefresh.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $200' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  void result.current.refresh({ zones: ['payments'] })
  await expect.poll(() => requestCount).toBe(2)
  pendingSecondRefresh.resolve(undefined)

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $200' }])
})

test('a refresh of the view aborts the running request of a zone in its content', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const paymentsSignals: (AbortSignal | null | undefined)[] = []
  let paymentsRequestCount = 0
  let viewRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () => {
      viewRequestCount += 1
      return HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      paymentsRequestCount += 1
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
  onTestFinished(() => {
    pendingPayments.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: (input, init) => {
      if (input === '/backlit/zones/invoices/payments/42') {
        paymentsSignals.push(init?.signal)
      }
      return globalThis.fetch(input, init)
    },
  })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  void result.current.refresh({ zones: ['payments'] })
  await expect.poll(() => paymentsRequestCount).toBe(1)

  await result.current.refresh()

  await expect.poll(() => viewRequestCount).toBe(2)
  await expect.poll(() => paymentsSignals.map((signal) => signal?.aborted)).toEqual([true])
})

test('a zone gives slow true when its refresh runs for 3000ms, and false at 2999ms', async ({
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
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingPayments.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  void result.current.refresh({ zones: ['payments'] })
  await moveClock(0)

  await moveClock(2999)
  expect(result.current.payments.slow).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.payments.slow).toBe(true)
})

test('a refresh of a zone percent-encodes each arg in the path of its request', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['a/b'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const requestedPaths: string[] = []
  worker.use(
    http.get('/backlit/zones/invoices/payments/:id', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zones: ['payments'] })

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  expect(requestedPaths).toEqual(['/backlit/zones/invoices/payments/a%2Fb'])
})

test.for([
  { description: 'a success response with no content', body: { ...successResponse } },
  { description: 'a refresh response', body: { ...refreshResponse } },
])(
  'a refresh of a zone that gives $description leaves the zone "ready" with no content',
  async ({ body }, { worker }) => {
    const paymentsZone: ZoneNode = {
      kind: 'zone',
      id: 'payments',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
    }
    worker.use(
      http.get('/backlit/zones/invoices/payments/42', () =>
        HttpResponse.json(body, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
      )
    )
    const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
    const { result } = await renderHook(
      () => ({
        payments: useZone(paymentsZone),
        refresh: useRefresh(),
      }),
      { wrapper: Provider }
    )

    await result.current.refresh({ zones: ['payments'] })

    await expect.poll(() => result.current.payments.content).toEqual([])
    expect(result.current.payments.state).toBe('ready')
  }
)

test('a refresh of a zone that gives a success response with no zone node leaves the zone "ready" with no content', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Paid $100' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zones: ['payments'] })

  await expect.poll(() => result.current.payments.content).toEqual([])
  expect(result.current.payments.state).toBe('ready')
})

test('a refresh of the view gives its zones the content of its new response', async ({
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
  const updatedActivityZone: ZoneNode = {
    ...activityZone,
    slots: { content: [{ kind: 'note', text: 'Activity from payments' }] as unknown as Slot },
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
              slots: { content: [{ kind: 'note', text: 'Paid $100' }, updatedActivityZone] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      payments: useZone(paymentsZone),
      activity: useZone(activityZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  await result.current.refresh({ zones: ['payments'] })
  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }, updatedActivityZone])
  await expect
    .poll(() => result.current.activity.content)
    .toEqual([{ kind: 'note', text: 'Activity from payments' }])

  await result.current.refresh()

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $0' }, activityZone])
  await expect
    .poll(() => result.current.activity.content)
    .toEqual([{ kind: 'note', text: 'Activity v1' }])
})
