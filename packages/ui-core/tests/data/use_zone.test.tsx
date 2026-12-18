import { expect, onTestFinished, test, vi } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import { useRefresh, useView, useViewAddress, useZone } from '../../src/main.ts'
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

test('a zone shows the content that its parent sends inline, with no request of its own', async () => {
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
    () => ({
      view: useView(useViewAddress()),
      payments: useZone(paymentsZone),
    }),
    { wrapper: Provider }
  )

  await expect.poll(() => result.current.view.state).toBe('ready')
  expect(result.current.payments.content).toEqual([noteBlock('Paid $0')])
  expect(result.current.payments.state).toBe('ready')
  expect(server.recordedRequests.map((request) => request.url)).toEqual([
    '/backlit/manifest',
    '/backlit/views/invoices/show/42',
  ])
})

test('a refresh of a zone requests "/backlit/zones/invoices/payments/42" with its zone ID', async () => {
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
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zones: ['payments'] })

  await expect.poll(() => result.current.payments.content).toEqual([noteBlock('Paid $100')])
  expect(
    server.requestsForUrl('/backlit/zones/invoices/payments/42').map((request) => request.zoneId)
  ).toEqual(['payments'])
})

test('a refreshed zone gives the state "refreshing" with its old content while the view stays "ready"', async () => {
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
  server.delayResponses('/backlit/zones/invoices/payments/42')

  void result.current.refresh({ zones: ['payments'] })

  await expect.poll(() => result.current.payments.state).toBe('refreshing')
  expect(result.current.payments.content).toEqual([noteBlock('Paid $0')])
  expect(result.current.view.state).toBe('ready')
})

test('a failed refresh of a zone gives the state "error", and the old content stays', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/zones/invoices/payments/42': errorResponse(500, 'The payments service is down'),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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
  expect(result.current.payments.content).toEqual([noteBlock('Paid $0')])
})

test('a nested zone takes its new content from the response of its parent', async () => {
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
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [
          noteBlock('Paid $100'),
          zoneNode({
            id: 'activity',
            resource: 'invoices',
            args: ['42'],
            content: [noteBlock('Activity from payments')],
          }),
        ],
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
      activity: useZone(activityZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zones: ['payments'] })

  await expect
    .poll(() => result.current.activity.content)
    .toEqual([noteBlock('Activity from payments')])
  expect(server.requestsForUrl('/backlit/zones/invoices/activity/42')).toEqual([])
})

test('nested zone first, then parent: the request of the parent aborts the request of the nested zone', async () => {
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
    content: [activityZone],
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
    () => ({
      payments: useZone(paymentsZone),
      activity: useZone(activityZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  server.delayResponses('/backlit/zones/invoices/activity/42')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  void result.current.refresh({ zones: ['activity'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/activity/42').length)
    .toBe(1)

  void result.current.refresh({ zones: ['payments'] })

  await expect
    .poll(() =>
      server
        .requestsForUrl('/backlit/zones/invoices/activity/42')
        .map((request) => request.signal?.aborted)
    )
    .toEqual([true])
})

test('nested zone first, then parent: the nested zone shows the content of the response of its parent', async () => {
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
  const updatedActivityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity from payments')],
  })
  const server = createTestServer({
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100'), updatedActivityZone],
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
  })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      activity: useZone(activityZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  server.delayResponses('/backlit/zones/invoices/activity/42')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  void result.current.refresh({ zones: ['activity'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/activity/42').length)
    .toBe(1)
  void result.current.refresh({ zones: ['payments'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)

  server.sendNextResponse('/backlit/zones/invoices/payments/42')

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([noteBlock('Paid $100'), updatedActivityZone])
  await expect
    .poll(() => result.current.activity.content)
    .toEqual([noteBlock('Activity from payments')])
})

test('parent first, then nested zone: the nested zone keeps the content of its own newer request', async () => {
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
  const updatedActivityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity from payments')],
  })
  const server = createTestServer({
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100'), updatedActivityZone],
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
  })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      activity: useZone(activityZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  void result.current.refresh({ zones: ['payments'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)
  void result.current.refresh({ zones: ['activity'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/activity/42').length)
    .toBe(1)
  server.sendNextResponse('/backlit/zones/invoices/activity/42')
  await expect.poll(() => result.current.activity.content).toEqual([noteBlock('Activity v2')])

  server.sendNextResponse('/backlit/zones/invoices/payments/42')

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([noteBlock('Paid $100'), updatedActivityZone])
  expect(result.current.activity.content).toEqual([noteBlock('Activity v2')])
})

test('parent first, then nested zone: a nested zone that is still loading keeps its content when the parent responds', async () => {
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
  const updatedActivityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity from payments')],
  })
  const server = createTestServer({
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100'), updatedActivityZone],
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
  })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      activity: useZone(activityZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  void result.current.refresh({ zones: ['payments'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)
  void result.current.refresh({ zones: ['activity'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/activity/42').length)
    .toBe(1)

  server.sendNextResponse('/backlit/zones/invoices/payments/42')

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([noteBlock('Paid $100'), updatedActivityZone])
  expect(result.current.activity.content).toEqual([noteBlock('Activity v1')])
  expect(result.current.activity.state).toBe('refreshing')
})

test('a second refresh of the same zone aborts the first request', async () => {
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
    }),
    { wrapper: Provider }
  )
  server.delayResponses('/backlit/zones/invoices/payments/42')
  void result.current.refresh({ zones: ['payments'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)

  void result.current.refresh({ zones: ['payments'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(2)

  expect(
    server
      .requestsForUrl('/backlit/zones/invoices/payments/42')
      .map((request) => request.signal?.aborted)
  ).toEqual([true, false])
})

test('a second refresh of the same zone shows the second response', async () => {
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
    }),
    { wrapper: Provider }
  )
  server.delayResponses('/backlit/zones/invoices/payments/42')
  void result.current.refresh({ zones: ['payments'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)
  server.setResponse(
    '/backlit/zones/invoices/payments/42',
    successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $200')],
      }),
    ])
  )

  void result.current.refresh({ zones: ['payments'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(2)
  server.sendNextResponse('/backlit/zones/invoices/payments/42')

  await expect.poll(() => result.current.payments.content).toEqual([noteBlock('Paid $200')])
})

test('a refresh of the view aborts the running request of a zone in its content', async () => {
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
  server.delayResponses('/backlit/zones/invoices/payments/42')
  void result.current.refresh({ zones: ['payments'] })
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)

  void result.current.refresh()

  await expect
    .poll(() =>
      server
        .requestsForUrl('/backlit/zones/invoices/payments/42')
        .map((request) => request.signal?.aborted)
    )
    .toEqual([true])
})

test('a zone gives slow true when its refresh runs for 3000ms, and false at 2999ms', async () => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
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
  server.delayResponses('/backlit/zones/invoices/payments/42')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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

test('a refresh of a zone percent-encodes each arg in the path of its request', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['a/b'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/zones/invoices/payments/a%2Fb': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['a/b'],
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
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zones: ['payments'] })

  await expect.poll(() => result.current.payments.content).toEqual([noteBlock('Paid $100')])
})

test.each([
  {
    description: 'a success response with no content',
    body: { backlit: '0.4.0', type: 'success', status: 200 },
  },
  {
    description: 'a refresh response',
    body: { backlit: '0.4.0', type: 'refresh', status: 200 },
  },
])(
  'a refresh of a zone that gives $description leaves the zone "ready" with no content',
  async ({ body }) => {
    const paymentsZone = zoneNode({
      id: 'payments',
      resource: 'invoices',
      args: ['42'],
      content: [noteBlock('Paid $0')],
    })
    const server = createTestServer({
      '/backlit/zones/invoices/payments/42': { body },
    })
    const { Provider } = createDataTestProvider({
      initialPath: '/invoices/show/42',
      fetch: server.fetch,
    })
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

test('a refresh of a zone that gives a success response with no zone node leaves the zone "ready" with no content', async () => {
  const paymentsZone = zoneNode({
    id: 'payments',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Paid $0')],
  })
  const server = createTestServer({
    '/backlit/zones/invoices/payments/42': {
      body: { backlit: '0.4.0', type: 'success', status: 200, content: [noteBlock('Paid $100')] },
    },
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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

test('a refresh of the view gives its zones the content of its new response', async () => {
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
  const updatedActivityZone = zoneNode({
    id: 'activity',
    resource: 'invoices',
    args: ['42'],
    content: [noteBlock('Activity from payments')],
  })
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([paymentsZone]),
    '/backlit/zones/invoices/payments/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $100'), updatedActivityZone],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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
    .toEqual([noteBlock('Paid $100'), updatedActivityZone])
  await expect
    .poll(() => result.current.activity.content)
    .toEqual([noteBlock('Activity from payments')])

  await result.current.refresh()

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([noteBlock('Paid $0'), activityZone])
  await expect.poll(() => result.current.activity.content).toEqual([noteBlock('Activity v1')])
})
