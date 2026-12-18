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
  zoneNode,
} from '../helpers/test_server.ts'

test('a zone shows the content that its parent sends inline, with no request of its own', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })

  await render(<ViewProbe />, { wrapper: Provider })

  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(page.getByText('payments state: ready', { exact: true })).toBeVisible()
  expect(server.recordedRequests.map((request) => request.url)).toEqual([
    '/backlit/manifest',
    '/backlit/views/invoices/show/42',
  ])
})

test('a refresh of a zone requests "/backlit/zones/invoices/payments/42" with its zone ID', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  expect(
    server.requestsForUrl('/backlit/zones/invoices/payments/42').map((request) => request.zoneId)
  ).toEqual(['payments'])
})

test('a refreshed zone gives the state "refreshing" with its old content while the view stays "ready"', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('payments state: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(page.getByText('view state: ready', { exact: true })).toBeVisible()
})

test('a failed refresh of a zone gives the state "error", and the old content stays', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
    ]),
    '/backlit/zones/invoices/payments/42': errorResponse(500, 'The payments service is down'),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('payments state: error', { exact: true })).toBeVisible()
  await expect
    .element(
      page.getByText('payments error: {"status":500,"message":"The payments service is down"}', {
        exact: true,
      })
    )
    .toBeVisible()
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
})

test('a nested zone takes its new content from the response of its parent', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [
          noteBlock('Paid $0'),
          zoneNode({
            id: 'activity',
            resource: 'invoices',
            args: ['42'],
            content: [noteBlock('Activity v1')],
          }),
        ],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('Activity from payments', { exact: true })).toBeVisible()
  expect(server.requestsForUrl('/backlit/zones/invoices/activity/42')).toEqual([])
})

test('nested zone first, then parent: the request of the parent aborts the request of the nested zone', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [
          zoneNode({
            id: 'activity',
            resource: 'invoices',
            args: ['42'],
            content: [noteBlock('Activity v1')],
          }),
        ],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/activity/42')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/activity/42').length)
    .toBe(1)

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect
    .poll(() =>
      server
        .requestsForUrl('/backlit/zones/invoices/activity/42')
        .map((request) => request.signal?.aborted)
    )
    .toEqual([true])
})

test('nested zone first, then parent: the nested zone shows the content of the response of its parent', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [
          noteBlock('Paid $0'),
          zoneNode({
            id: 'activity',
            resource: 'invoices',
            args: ['42'],
            content: [noteBlock('Activity v1')],
          }),
        ],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/activity/42')
  server.delayResponses('/backlit/zones/invoices/payments/42')
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/activity/42').length)
    .toBe(1)
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)

  server.sendNextResponse('/backlit/zones/invoices/payments/42')

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity from payments', { exact: true })).toBeVisible()
})

test('parent first, then nested zone: the nested zone keeps the content of its own newer request', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [
          noteBlock('Paid $0'),
          zoneNode({
            id: 'activity',
            resource: 'invoices',
            args: ['42'],
            content: [noteBlock('Activity v1')],
          }),
        ],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/activity/42').length)
    .toBe(1)
  server.sendNextResponse('/backlit/zones/invoices/activity/42')
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()

  server.sendNextResponse('/backlit/zones/invoices/payments/42')

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('Activity from payments', { exact: true }))
    .not.toBeInTheDocument()
})

test('parent first, then nested zone: a nested zone that is still loading keeps its content when the parent responds', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [
          noteBlock('Paid $0'),
          zoneNode({
            id: 'activity',
            resource: 'invoices',
            args: ['42'],
            content: [noteBlock('Activity v1')],
          }),
        ],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/activity/42').length)
    .toBe(1)

  server.sendNextResponse('/backlit/zones/invoices/payments/42')

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity state: refreshing', { exact: true })).toBeVisible()
})

test('a second refresh of the same zone aborts the first request', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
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
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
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

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(2)
  server.sendNextResponse('/backlit/zones/invoices/payments/42')

  await expect.element(page.getByText('Paid $200', { exact: true })).toBeVisible()
})

test('a refresh of the view aborts the running request of a zone in its content', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect
    .poll(() =>
      server
        .requestsForUrl('/backlit/zones/invoices/payments/42')
        .map((request) => request.signal?.aborted)
    )
    .toEqual([true])
})

test('a zone gives slow "yes" when its refresh runs for 3000ms, and "no" at 2999ms', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  // TanStack Query tells the zone of its request on the fake clock. The zone renders, and starts its timer, before the clock moves on.
  await vi.advanceTimersByTimeAsync(0)

  await moveClock(2999)
  expect(page.getByText('payments slow: no', { exact: true }).query()).not.toBeNull()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('payments slow: yes', { exact: true })).toBeVisible()
})

test('a refresh of a zone percent-encodes each arg in the path of its request', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['a/b'],
        content: [noteBlock('Paid $0')],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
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
    const server = createTestServer({
      '/backlit/manifest': createManifestResponse(),
      '/backlit/views/invoices/show/42': successResponse([
        zoneNode({
          id: 'payments',
          resource: 'invoices',
          args: ['42'],
          content: [noteBlock('Paid $0')],
        }),
      ]),
      '/backlit/zones/invoices/payments/42': { body },
    })
    const { Provider } = createDataTestProvider({
      initialPath: '/invoices/show/42',
      fetch: server.fetch,
    })
    await render(<ViewProbe />, { wrapper: Provider })
    await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

    await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

    await expect.element(page.getByText('Paid $0', { exact: true })).not.toBeInTheDocument()
    await expect.element(page.getByText('payments state: ready', { exact: true })).toBeVisible()
  }
)

test('a refresh of a zone that gives a success response with no zone node leaves the zone "ready" with no content', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
    ]),
    '/backlit/zones/invoices/payments/42': {
      body: { backlit: '0.4.0', type: 'success', status: 200, content: [noteBlock('Paid $100')] },
    },
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('Paid $0', { exact: true })).not.toBeInTheDocument()
  await expect.element(page.getByText('Paid $100', { exact: true })).not.toBeInTheDocument()
  await expect.element(page.getByText('payments state: ready', { exact: true })).toBeVisible()
})

test('a refresh of the view gives its zones the content of its new response', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [
          noteBlock('Paid $0'),
          zoneNode({
            id: 'activity',
            resource: 'invoices',
            args: ['42'],
            content: [noteBlock('Activity v1')],
          }),
        ],
      }),
    ]),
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
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
})
