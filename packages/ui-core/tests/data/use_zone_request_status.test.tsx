import { useEffect, useState } from 'react'
import { expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render, renderHook } from 'vitest-browser-react'

import {
  E_MISSING_DATA_PROVIDER,
  useView,
  useViewAddress,
  useZoneRequestStatus,
  type ZoneRequestStatus,
} from '../../src/main.ts'
import { moveClock } from '../helpers/clock.ts'
import {
  ContentProbe,
  FixedViewProbe,
  RefreshButton,
  ZoneRequestStatusViewProbe,
} from '../helpers/data_probes.tsx'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import {
  cardBlock,
  createManifestResponse,
  createTestServer,
  errorResponse,
  noteBlock,
  successResponse,
  zoneNode,
} from '../helpers/test_server.ts'

test('useZoneRequestStatus reports no failures or slow requests when every zone is ready', async () => {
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

  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await expect.element(page.getByText('failed zone IDs: []', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus reports a failed direct zone', async () => {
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
    '/backlit/zones/invoices/payments/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect
    .element(page.getByText('failed zone IDs: ["payments"]', { exact: true }))
    .toBeVisible()
})

test('useZoneRequestStatus reports both a failed parent zone and a failed nested zone', async () => {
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
    '/backlit/zones/invoices/payments/42': errorResponse(500),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect
    .element(page.getByText('failed zone IDs: ["payments"]', { exact: true }))
    .toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  await expect
    .element(page.getByText('failed zone IDs: ["payments","activity"]', { exact: true }))
    .toBeVisible()
})

test('useZoneRequestStatus finds a failed zone nested inside a block slot', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      cardBlock('summary', [
        zoneNode({
          id: 'payments',
          resource: 'invoices',
          args: ['42'],
          content: [noteBlock('Paid $0')],
        }),
      ]),
    ]),
    '/backlit/zones/invoices/payments/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect
    .element(page.getByText('failed zone IDs: ["payments"]', { exact: true }))
    .toBeVisible()
})

test('useZoneRequestStatus lists a failed zone once when its ID appears in more than one slot', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      cardBlock('first', [
        zoneNode({
          id: 'payments',
          resource: 'invoices',
          args: ['42'],
          content: [noteBlock('Paid $0')],
        }),
      ]),
      cardBlock('second', [
        zoneNode({
          id: 'payments',
          resource: 'invoices',
          args: ['42'],
          content: [noteBlock('Paid $0')],
        }),
      ]),
    ]),
    '/backlit/zones/invoices/payments/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(
    <>
      <ZoneRequestStatusViewProbe />
      <RefreshButton label="Reload payments" target={{ zones: ['payments'] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Paid $0', { exact: true }).nth(1)).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Reload payments' }))

  await expect
    .element(page.getByText('failed zone IDs: ["payments"]', { exact: true }))
    .toBeVisible()
})

test('useZoneRequestStatus omits a failed zone ID during a retry', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v1')],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect
    .element(page.getByText('failed zone IDs: ["activity"]', { exact: true }))
    .toBeVisible()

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
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  await expect.element(page.getByText('failed zone IDs: []', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus omits the zone ID after a successful retry', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v1')],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect
    .element(page.getByText('failed zone IDs: ["activity"]', { exact: true }))
    .toBeVisible()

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
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('failed zone IDs: []', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus reports a failed nested zone added when its parent zone refreshes', async () => {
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
        content: [
          noteBlock('Paid $100'),
          zoneNode({
            id: 'activity',
            resource: 'invoices',
            args: ['42'],
            content: [noteBlock('Activity v1')],
          }),
        ],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  await expect
    .element(page.getByText('failed zone IDs: ["activity"]', { exact: true }))
    .toBeVisible()
})

test('useZoneRequestStatus stops reporting a failed nested zone removed when its parent zone refreshes', async () => {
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
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect
    .element(page.getByText('failed zone IDs: ["activity"]', { exact: true }))
    .toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('failed zone IDs: []', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus ignores a failed zone outside its content tree', async () => {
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
    '/backlit/views/customers/index': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Customer activity')],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(
    <>
      <ZoneRequestStatusViewProbe />
      <FixedViewProbe name="customers" address={{ resource: 'customers', view: 'index' }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Customer activity', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect.element(page.getByText('activity state: error', { exact: true })).toBeVisible()

  await expect.element(page.getByText('failed zone IDs: []', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus ignores a slow zone outside its content tree', async () => {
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
    '/backlit/views/customers/index': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Customer activity')],
      }),
    ]),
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
  await render(
    <>
      <ZoneRequestStatusViewProbe />
      <FixedViewProbe name="customers" address={{ resource: 'customers', view: 'index' }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Customer activity', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  vi.useRealTimers()

  await expect.element(page.getByText('activity slow: yes', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus marks a zone as slow at 3000 ms but not at 2999 ms', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v1')],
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
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)

  await moveClock(2999)
  expect(page.getByText('slow zone: no', { exact: true }).query()).not.toBeNull()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus clears hasSlowZone when a slow zone succeeds', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v1')],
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
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()

  server.sendNextResponse('/backlit/zones/invoices/activity/42')

  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus clears hasSlowZone when a slow zone fails', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v1')],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()

  server.sendNextResponse('/backlit/zones/invoices/activity/42')

  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('failed zone IDs: ["activity"]', { exact: true }))
    .toBeVisible()
})

test('useZoneRequestStatus times the oldest active zone request even when it appears later in the tree', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v1')],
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
    slowAfterMilliseconds: 2000,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(600)
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await vi.advanceTimersByTimeAsync(0)

  await moveClock(1399)
  expect(page.getByText('slow zone: no', { exact: true }).query()).not.toBeNull()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()
})

test('the slow flag clears when the slow zone finishes while a newer zone is still below the threshold', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v1')],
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
    slowAfterMilliseconds: 2000,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(600)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1400)
  expect(page.getByText('slow zone: yes', { exact: true }).query()).not.toBeNull()

  server.sendNextResponse('/backlit/zones/invoices/payments/42')
  await moveClock(0)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('a newer zone reaches the slow threshold on its own schedule after an earlier slow zone finishes', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v1')],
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
    slowAfterMilliseconds: 2000,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(600)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1400)
  server.sendNextResponse('/backlit/zones/invoices/payments/42')
  await moveClock(0)

  await moveClock(599)
  expect(page.getByText('slow zone: no', { exact: true }).query()).not.toBeNull()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()
})

test('the slow flag stays set when another zone is already slow', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v1')],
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
    slowAfterMilliseconds: 1000,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(200)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1100)
  expect(page.getByText('slow zone: yes', { exact: true }).query()).not.toBeNull()

  server.sendNextResponse('/backlit/zones/invoices/payments/42')
  await moveClock(0)
  vi.useRealTimers()

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()
})

test('a second refresh of the same zone restarts the timer after aborting the first', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v1')],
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
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(800)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)

  await moveClock(1999)
  expect(page.getByText('slow zone: no', { exact: true }).query()).not.toBeNull()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus clears hasSlowZone when a parent zone refresh removes a slow nested zone', async () => {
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
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/activity/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await vi.advanceTimersByTimeAsync(0)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  vi.useRealTimers()
  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()

  server.sendNextResponse('/backlit/zones/invoices/payments/42')

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus clears hasSlowZone when navigating away from a view whose zone is already slow', async () => {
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
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
  })
  await render(<ZoneRequestStatusViewProbe links={['/customers/index']} />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await vi.advanceTimersByTimeAsync(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))
  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()

  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus reports a slow request when the new content includes an already slow zone', async () => {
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
    slowAfterMilliseconds: 1000,
  })
  const { rerender } = await render(<ZoneRequestStatusViewProbe shouldIncludeContent={false} />, {
    wrapper: Provider,
  })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  expect(page.getByText('payments slow: yes', { exact: true }).query()).not.toBeNull()
  expect(page.getByText('slow zone: no', { exact: true }).query()).not.toBeNull()

  await rerender(<ZoneRequestStatusViewProbe shouldIncludeContent />)
  await moveClock(0)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus cancels a pending slow timer when navigating to another view', async () => {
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
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
  })
  await render(<ZoneRequestStatusViewProbe links={['/customers/index']} />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await vi.advanceTimersByTimeAsync(0)
  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))
  await moveClock(0)
  expect(page.getByText('Northwind', { exact: true }).query()).not.toBeNull()

  await moveClock(1500)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus unsubscribes from zones of an earlier view after navigating away', async () => {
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
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
  })
  await render(
    <>
      <ZoneRequestStatusViewProbe links={['/customers/index']} />
      <FixedViewProbe
        name="invoice"
        address={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Paid $0', { exact: true }).first()).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))
  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  vi.useRealTimers()

  await expect.element(page.getByText('payments slow: yes', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus preserves the result and failedZoneIds references across rerenders when no zone has failed', async () => {
  const renderSnapshots: {
    rerenderClickCount: number
    zoneRequestStatus: ZoneRequestStatus
    failedZoneIds: string[]
  }[] = []

  function SnapshotProbe() {
    const view = useView(useViewAddress())
    const zoneRequestStatus = useZoneRequestStatus(view.content)
    const [rerenderClickCount, setRerenderClickCount] = useState(0)
    useEffect(() => {
      renderSnapshots.push({
        rerenderClickCount,
        zoneRequestStatus,
        failedZoneIds: zoneRequestStatus.failedZoneIds,
      })
    })
    return (
      <section aria-label="Zone request status">
        <button
          type="button"
          onClick={() => {
            setRerenderClickCount((count) => count + 1)
          }}
        >
          Rerender probe
        </button>
        <p>rerender clicks: {rerenderClickCount}</p>
        <ContentProbe content={view.content} />
      </section>
    )
  }

  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v1')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(<SnapshotProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await expect.poll(() => renderSnapshots.at(-1)?.rerenderClickCount).toBe(0)
  const before = renderSnapshots.at(-1)
  if (before === undefined) {
    throw new Error('Expected a snapshot before rerender')
  }

  await userEvent.click(page.getByRole('button', { name: 'Rerender probe' }))
  await expect.element(page.getByText('rerender clicks: 1', { exact: true })).toBeVisible()
  await expect.poll(() => renderSnapshots.at(-1)?.rerenderClickCount).toBe(1)
  const after = renderSnapshots.at(-1)
  if (after === undefined) {
    throw new Error('Expected a snapshot after rerender')
  }

  expect(after).not.toBe(before)
  expect(after.zoneRequestStatus).toBe(before.zoneRequestStatus)
  expect(after.failedZoneIds).toBe(before.failedZoneIds)
})

test('useZoneRequestStatus preserves the result and failedZoneIds references across rerenders while a zone stays failed', async () => {
  const renderSnapshots: {
    rerenderClickCount: number
    zoneRequestStatus: ZoneRequestStatus
    failedZoneIds: string[]
  }[] = []

  function SnapshotProbe() {
    const view = useView(useViewAddress())
    const zoneRequestStatus = useZoneRequestStatus(view.content)
    const [rerenderClickCount, setRerenderClickCount] = useState(0)
    useEffect(() => {
      renderSnapshots.push({
        rerenderClickCount,
        zoneRequestStatus,
        failedZoneIds: zoneRequestStatus.failedZoneIds,
      })
    })
    return (
      <section aria-label="Zone request status">
        <button
          type="button"
          onClick={() => {
            setRerenderClickCount((count) => count + 1)
          }}
        >
          Rerender probe
        </button>
        <p>rerender clicks: {rerenderClickCount}</p>
        <p>failed zone IDs: {JSON.stringify(zoneRequestStatus.failedZoneIds)}</p>
        <ContentProbe content={view.content} />
      </section>
    )
  }

  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      zoneNode({
        id: 'activity',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Activity v1')],
      }),
    ]),
    '/backlit/zones/invoices/activity/42': errorResponse(500),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(<SnapshotProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect
    .element(page.getByText('failed zone IDs: ["activity"]', { exact: true }))
    .toBeVisible()
  await expect.poll(() => renderSnapshots.at(-1)?.failedZoneIds).toEqual(['activity'])
  const before = renderSnapshots.at(-1)
  if (before === undefined) {
    throw new Error('Expected a snapshot before rerender')
  }

  await userEvent.click(page.getByRole('button', { name: 'Rerender probe' }))
  await expect.element(page.getByText('rerender clicks: 1', { exact: true })).toBeVisible()
  await expect.poll(() => renderSnapshots.at(-1)?.rerenderClickCount).toBe(1)
  const after = renderSnapshots.at(-1)
  if (after === undefined) {
    throw new Error('Expected a snapshot after rerender')
  }

  expect(after).not.toBe(before)
  expect(after.zoneRequestStatus).toBe(before.zoneRequestStatus)
  expect(after.failedZoneIds).toBe(before.failedZoneIds)
})

test('useZoneRequestStatus outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useZoneRequestStatus([]))

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
