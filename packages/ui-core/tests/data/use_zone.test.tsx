import type { Slot, ZoneNode } from '@usebacklit/protocol'
import { http, HttpResponse } from 'msw'
import { expect, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render, renderHook } from 'vitest-browser-react'

import { useRefresh, useView, useViewAddress, useZone } from '../../src/main.ts'
import {
  appManifest,
  BACKLIT_MEDIA_TYPE,
  errorResponse,
  refreshResponse,
  successResponse,
} from '../fixtures/responses.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { test } from '../helpers/test.ts'
import { RefreshButton, TestViewZones, TestZone } from '../helpers/zones.tsx'

test('a zone shows the content that its parent sends inline, with no request of its own', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-1',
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
    id: 'zone-1',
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

  await result.current.refresh({ zones: ['zone-1'] })

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  expect(receivedZoneIds).toEqual(['zone-1'])
})

test('a refreshed zone gives the state "refreshing" with its old content while the view stays "ready"', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-1',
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

  void result.current.refresh({ zones: ['zone-1'] })

  await expect.poll(() => result.current.payments.state).toBe('refreshing')
  expect(result.current.payments.content).toEqual([{ kind: 'note', text: 'Paid $0' }])
  expect(result.current.view.state).toBe('ready')
})

test('a failed refresh of a zone gives the state "error", and the old content stays', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-1',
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

  await result.current.refresh({ zones: ['zone-1'] })

  await expect.poll(() => result.current.payments.state).toBe('error')
  expect(result.current.payments.error).toEqual({
    status: 500,
    message: 'The payments service is down',
  })
  expect(result.current.payments.content).toEqual([{ kind: 'note', text: 'Paid $0' }])
})

test('a nested zone inside ZoneScope takes its new content from its parent refresh with no extra request', async ({
  worker,
}) => {
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-2',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-1',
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
  await render(
    <>
      <TestZone node={paymentsZone} />
      <RefreshButton label="Refresh activity" zones={['zone-2']} />
      <RefreshButton label="Refresh payments" zones={['zone-1']} />
    </>,
    { wrapper: Provider }
  )
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  expect(activityRequestCount).toBe(1)

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity from payments', { exact: true })).toBeVisible()
  expect(activityRequestCount).toBe(1)
})

test('refreshing a parent zone aborts its nested zone request without aborting a sibling zone', async ({
  worker,
}) => {
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-2',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-1',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [activityZone] },
  }
  const summaryZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-3',
    address: { resource: 'invoices', zone: 'summary', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Summary v1' }] as unknown as Slot },
  }
  const pendingActivity = Promise.withResolvers<undefined>()
  const pendingSummary = Promise.withResolvers<undefined>()
  const pendingPayments = Promise.withResolvers<undefined>()
  const activitySignals: (AbortSignal | null | undefined)[] = []
  const summarySignals: (AbortSignal | null | undefined)[] = []
  let activityRequestCount = 0
  let summaryRequestCount = 0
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
    }),
    http.get('/backlit/zones/invoices/summary/42', async () => {
      summaryRequestCount += 1
      await pendingSummary.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...summaryZone, slots: { content: [{ kind: 'note', text: 'Summary v2' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingActivity.resolve(undefined)
    pendingSummary.resolve(undefined)
    pendingPayments.resolve(undefined)
  })

  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: (input, init) => {
      if (input === '/backlit/zones/invoices/activity/42') {
        activitySignals.push(init?.signal)
      }
      if (input === '/backlit/zones/invoices/summary/42') {
        summarySignals.push(init?.signal)
      }
      return globalThis.fetch(input, init)
    },
  })
  await render(
    <>
      <TestZone node={paymentsZone} />
      <TestZone node={summaryZone} />
      <RefreshButton label="Refresh children" zones={['zone-2', 'zone-3']} />
      <RefreshButton label="Refresh payments" zones={['zone-1']} />
    </>,
    { wrapper: Provider }
  )
  await userEvent.click(page.getByRole('button', { name: 'Refresh children' }))
  await expect.poll(() => activityRequestCount).toBe(1)
  await expect.poll(() => summaryRequestCount).toBe(1)

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.poll(() => paymentsRequestCount).toBe(1)
  await expect.poll(() => activitySignals.map((signal) => signal?.aborted)).toEqual([true])
  expect(summarySignals.map((signal) => signal?.aborted)).toEqual([false])
})

test('a second refresh of the same zone aborts the first request', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-1',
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
  void result.current.refresh({ zones: ['zone-1'] })
  await expect.poll(() => paymentsRequestCount).toBe(1)

  void result.current.refresh({ zones: ['zone-1'] })
  await expect.poll(() => paymentsRequestCount).toBe(2)

  expect(paymentsSignals.map((signal) => signal?.aborted)).toEqual([true, false])
})

test('a second refresh of the same zone shows the second response', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-1',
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
  void result.current.refresh({ zones: ['zone-1'] })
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

  void result.current.refresh({ zones: ['zone-1'] })
  await expect.poll(() => requestCount).toBe(2)
  pendingSecondRefresh.resolve(undefined)

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $200' }])
})

test('a refresh of the view aborts the running request of a zone', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-1',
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
  void result.current.refresh({ zones: ['zone-1'] })
  await expect.poll(() => paymentsRequestCount).toBe(1)

  await result.current.refresh()

  await expect.poll(() => viewRequestCount).toBe(2)
  await expect.poll(() => paymentsSignals.map((signal) => signal?.aborted)).toEqual([true])
})

test('a refresh of the view resets zones to the new server tree even when a zone ID is reused', async ({
  worker,
}) => {
  let viewVersion = 1
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () => {
      const zone: ZoneNode =
        viewVersion === 1
          ? {
              kind: 'zone',
              id: 'zone-1',
              address: { resource: 'invoices', zone: 'payments', args: ['42'] },
              slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
            }
          : {
              kind: 'zone',
              id: 'zone-1',
              address: { resource: 'invoices', zone: 'billing', args: ['42'] },
              slots: { content: [{ kind: 'note', text: 'Billing summary' }] as unknown as Slot },
            }
      return HttpResponse.json(
        { ...successResponse, content: [zone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              id: 'zone-1',
              address: { resource: 'invoices', zone: 'payments', args: ['42'] },
              slots: { content: [{ kind: 'note', text: 'Paid $100' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )

  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  await render(
    <>
      <TestViewZones />
      <RefreshButton label="Refresh zone" zones={['zone-1']} />
      <RefreshButton label="Refresh view" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh zone' }))
  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()

  viewVersion = 2
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('Billing summary', { exact: true })).toBeVisible()
})

test('a refresh of a zone percent-encodes each arg in the path of its request', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-1',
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

  await result.current.refresh({ zones: ['zone-1'] })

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
      id: 'zone-1',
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

    await result.current.refresh({ zones: ['zone-1'] })

    await expect.poll(() => result.current.payments.content).toEqual([])
    expect(result.current.payments.state).toBe('ready')
  }
)

test('a refresh of a zone that gives a success response with no zone node leaves the zone "ready" with no content', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'zone-1',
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

  await result.current.refresh({ zones: ['zone-1'] })

  await expect.poll(() => result.current.payments.content).toEqual([])
  expect(result.current.payments.state).toBe('ready')
})
