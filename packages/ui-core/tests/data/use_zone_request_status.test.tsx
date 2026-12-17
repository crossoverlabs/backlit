import { expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { E_MISSING_DATA_PROVIDER, type ZoneRequestStatus } from '../../src/main.ts'
import { moveClock } from '../helpers/clock.ts'
import {
  ACTIVITY_ZONE_URL,
  BareZoneRequestStatusProbe,
  card,
  CUSTOMERS_VIEW_URL,
  createDataTestProvider,
  createTestServer,
  FixedViewProbe,
  INVOICE_VIEW_URL,
  createInvoiceTestServer,
  MANIFEST_RESPONSE,
  note,
  PAYMENTS_ZONE_URL,
  RefreshButton,
  refreshZone,
  success,
  SwitchableZoneRequestStatusProbe,
  zone,
  ZoneRequestStatusViewProbe,
} from '../helpers/data.tsx'

test('useZoneRequestStatus reports no failures or slow requests when every zone is ready', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)

  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()

  await expect.element(page.getByText('failed zone IDs: []', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus reports a failed direct zone', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.setResponse(PAYMENTS_ZONE_URL, {
    status: 500,
    body: { backlit: '0.4.0', type: 'error', status: 500 },
  })

  await refreshZone('payments')

  await expect
    .element(page.getByText('failed zone IDs: ["payments"]', { exact: true }))
    .toBeVisible()
})

test('useZoneRequestStatus reports both a failed parent zone and a failed nested zone', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.setResponse(PAYMENTS_ZONE_URL, {
    status: 500,
    body: { backlit: '0.4.0', type: 'error', status: 500 },
  })
  server.setResponse(ACTIVITY_ZONE_URL, {
    status: 500,
    body: { backlit: '0.4.0', type: 'error', status: 500 },
  })
  await refreshZone('payments')
  await expect
    .element(page.getByText('failed zone IDs: ["payments"]', { exact: true }))
    .toBeVisible()

  await refreshZone('activity')

  await expect
    .element(page.getByText('failed zone IDs: ["payments","activity"]', { exact: true }))
    .toBeVisible()
})

test('useZoneRequestStatus finds a failed zone nested inside a block slot', async () => {
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([card('summary', [zone('payments', [note('Paid $0')])])]),
    [PAYMENTS_ZONE_URL]: { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } },
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await refreshZone('payments')

  await expect
    .element(page.getByText('failed zone IDs: ["payments"]', { exact: true }))
    .toBeVisible()
})

test('useZoneRequestStatus lists a failed zone once when its ID appears in more than one slot', async () => {
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([
      card('first', [zone('payments', [note('Paid $0')])]),
      card('second', [zone('payments', [note('Paid copy')])]),
    ]),
    [PAYMENTS_ZONE_URL]: { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } },
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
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
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.setResponse(ACTIVITY_ZONE_URL, {
    status: 500,
    body: { backlit: '0.4.0', type: 'error', status: 500 },
  })
  await refreshZone('activity')
  await expect
    .element(page.getByText('failed zone IDs: ["activity"]', { exact: true }))
    .toBeVisible()

  server.setResponse(ACTIVITY_ZONE_URL, success([zone('activity', [note('Activity v2')])]))
  server.delayResponses(ACTIVITY_ZONE_URL)
  await refreshZone('activity')

  await expect.element(page.getByText('failed zone IDs: []', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus omits the zone ID after a successful retry', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.setResponse(ACTIVITY_ZONE_URL, {
    status: 500,
    body: { backlit: '0.4.0', type: 'error', status: 500 },
  })
  await refreshZone('activity')
  await expect
    .element(page.getByText('failed zone IDs: ["activity"]', { exact: true }))
    .toBeVisible()

  server.setResponse(ACTIVITY_ZONE_URL, success([zone('activity', [note('Activity v2')])]))
  await refreshZone('activity')

  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('failed zone IDs: []', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus reports a failed nested zone added when its parent zone refreshes', async () => {
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([zone('payments', [note('Paid $0')])]),
    [PAYMENTS_ZONE_URL]: success([
      zone('payments', [note('Paid $100'), zone('activity', [note('Activity v1')])]),
    ]),
    [ACTIVITY_ZONE_URL]: { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } },
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await refreshZone('payments')
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()

  await refreshZone('activity')

  await expect
    .element(page.getByText('failed zone IDs: ["activity"]', { exact: true }))
    .toBeVisible()
})

test('useZoneRequestStatus stops reporting a failed nested zone removed when its parent zone refreshes', async () => {
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([
      zone('payments', [note('Paid $0'), zone('activity', [note('Activity v1')])]),
    ]),
    [PAYMENTS_ZONE_URL]: success([zone('payments', [note('Paid $100')])]),
    [ACTIVITY_ZONE_URL]: { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } },
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await refreshZone('activity')
  await expect
    .element(page.getByText('failed zone IDs: ["activity"]', { exact: true }))
    .toBeVisible()

  await refreshZone('payments')

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('failed zone IDs: []', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus ignores a failed zone outside its content tree', async () => {
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([zone('payments', [note('Paid $0')])]),
    [CUSTOMERS_VIEW_URL]: success([zone('activity', [note('Customer activity')])]),
    [ACTIVITY_ZONE_URL]: { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } },
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(
    <>
      <ZoneRequestStatusViewProbe />
      <FixedViewProbe name="customers" address={{ resource: 'customers', view: 'index' }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Customer activity', { exact: true })).toBeVisible()

  await refreshZone('activity')
  await expect.element(page.getByText('activity state: error', { exact: true })).toBeVisible()

  await expect.element(page.getByText('failed zone IDs: []', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus ignores a slow zone outside its content tree', async () => {
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([zone('payments', [note('Paid $0')])]),
    [CUSTOMERS_VIEW_URL]: success([zone('activity', [note('Customer activity')])]),
    [ACTIVITY_ZONE_URL]: success([zone('activity', [note('Customer activity v2')])]),
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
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
  server.delayResponses(ACTIVITY_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  vi.useRealTimers()

  await expect.element(page.getByText('activity slow: yes', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus marks a zone as slow at 3000 ms but not at 2999 ms', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses(ACTIVITY_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  const startedAtMilliseconds =
    server.requestsForUrl(ACTIVITY_ZONE_URL).at(-1)?.startedAtMilliseconds ?? 0

  await moveClock(startedAtMilliseconds + 3000 - Date.now() - 1)
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus clears hasSlowZone when a slow zone succeeds', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
    slowAfterMilliseconds: 1000,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses(ACTIVITY_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()

  server.sendNextResponse(ACTIVITY_ZONE_URL)

  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus clears hasSlowZone when a slow zone fails', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
    slowAfterMilliseconds: 1000,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.setResponse(ACTIVITY_ZONE_URL, {
    status: 500,
    body: { backlit: '0.4.0', type: 'error', status: 500 },
  })
  server.delayResponses(ACTIVITY_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()

  server.sendNextResponse(ACTIVITY_ZONE_URL)

  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('failed zone IDs: ["activity"]', { exact: true }))
    .toBeVisible()
})

test('useZoneRequestStatus times the oldest active zone request even when it appears later in the tree', async () => {
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([
      zone('payments', [note('Paid $0')]),
      zone('activity', [note('Activity v1')]),
    ]),
    [PAYMENTS_ZONE_URL]: success([zone('payments', [note('Paid $100')])]),
    [ACTIVITY_ZONE_URL]: success([zone('activity', [note('Activity v2')])]),
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
    slowAfterMilliseconds: 2000,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses(PAYMENTS_ZONE_URL)
  server.delayResponses(ACTIVITY_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  const activityStartedAtMilliseconds =
    server.requestsForUrl(ACTIVITY_ZONE_URL).at(-1)?.startedAtMilliseconds ?? 0
  await moveClock(600)
  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)

  const remainingMilliseconds = activityStartedAtMilliseconds + 2000 - Date.now()
  await moveClock(remainingMilliseconds - 1)
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()
})

test('the slow flag clears until the remaining zone reaches the threshold', async () => {
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([
      zone('payments', [note('Paid $0')]),
      zone('activity', [note('Activity v1')]),
    ]),
    [PAYMENTS_ZONE_URL]: success([zone('payments', [note('Paid $100')])]),
    [ACTIVITY_ZONE_URL]: success([zone('activity', [note('Activity v2')])]),
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
    slowAfterMilliseconds: 2000,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses(PAYMENTS_ZONE_URL)
  server.delayResponses(ACTIVITY_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)
  const paymentsStartedAtMilliseconds =
    server.requestsForUrl(PAYMENTS_ZONE_URL).at(-1)?.startedAtMilliseconds ?? 0
  await moveClock(600)
  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  const activityStartedAtMilliseconds =
    server.requestsForUrl(ACTIVITY_ZONE_URL).at(-1)?.startedAtMilliseconds ?? 0

  await moveClock(paymentsStartedAtMilliseconds + 2000 - Date.now())
  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()

  server.sendNextResponse(PAYMENTS_ZONE_URL)
  await moveClock(0)
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()

  await moveClock(activityStartedAtMilliseconds + 2000 - Date.now() - 1)
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()
})

test('the slow flag stays set when another zone is already slow', async () => {
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([
      zone('payments', [note('Paid $0')]),
      zone('activity', [note('Activity v1')]),
    ]),
    [PAYMENTS_ZONE_URL]: success([zone('payments', [note('Paid $100')])]),
    [ACTIVITY_ZONE_URL]: success([zone('activity', [note('Activity v2')])]),
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
    slowAfterMilliseconds: 1000,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses(PAYMENTS_ZONE_URL)
  server.delayResponses(ACTIVITY_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(200)
  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1100)
  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()

  server.sendNextResponse(PAYMENTS_ZONE_URL)
  await moveClock(0)
  vi.useRealTimers()

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()
})

test('a second refresh of the same zone restarts the timer after aborting the first', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
    slowAfterMilliseconds: 2000,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses(ACTIVITY_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(800)
  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  const secondStartedAtMilliseconds =
    server.requestsForUrl(ACTIVITY_ZONE_URL).at(-1)?.startedAtMilliseconds ?? 0

  await moveClock(secondStartedAtMilliseconds + 2000 - Date.now() - 1)
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus clears hasSlowZone when a parent zone refresh removes a slow nested zone', async () => {
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([
      zone('payments', [note('Paid $0'), zone('activity', [note('Activity v1')])]),
    ]),
    [PAYMENTS_ZONE_URL]: success([zone('payments', [note('Paid $100')])]),
    [ACTIVITY_ZONE_URL]: success([zone('activity', [note('Activity v2')])]),
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
    slowAfterMilliseconds: 1000,
  })
  await render(<ZoneRequestStatusViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses(PAYMENTS_ZONE_URL)
  server.delayResponses(ACTIVITY_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)
  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()

  server.sendNextResponse(PAYMENTS_ZONE_URL)
  vi.useRealTimers()

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus clears hasSlowZone when navigating away from a view whose zone is already slow', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
    slowAfterMilliseconds: 1000,
  })
  await render(<ZoneRequestStatusViewProbe links={['/customers/index']} />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses(PAYMENTS_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))
  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()

  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus reports a slow request when the new content includes an already slow zone', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
    slowAfterMilliseconds: 1000,
  })
  await render(<SwitchableZoneRequestStatusProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses(PAYMENTS_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  await expect.element(page.getByText('payments slow: yes', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Toggle zone tracking' }))
  await moveClock(0)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: yes', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus cancels a pending slow timer when navigating to another view', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
    slowAfterMilliseconds: 1000,
  })
  await render(<ZoneRequestStatusViewProbe links={['/customers/index']} />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.delayResponses(PAYMENTS_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)
  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))
  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()

  await moveClock(1500)
  vi.useRealTimers()

  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus unsubscribes from zones of an earlier view after navigating away', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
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
  await expect.element(page.getByText('Activity v1', { exact: true }).first()).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))
  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()
  server.delayResponses(PAYMENTS_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  vi.useRealTimers()

  await expect.element(page.getByText('payments slow: yes', { exact: true })).toBeVisible()
  await expect.element(page.getByText('slow zone: no', { exact: true })).toBeVisible()
})

test('useZoneRequestStatus preserves the result and failedZoneIds references across rerenders when no zone has failed', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  const renderSnapshots: {
    rerenderClickCount: number
    zoneRequestStatus: ZoneRequestStatus
    failedZoneIds: string[]
  }[] = []
  await render(<ZoneRequestStatusViewProbe renderSnapshots={renderSnapshots} />, {
    wrapper: Provider,
  })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await expect.poll(() => renderSnapshots.at(-1)?.rerenderClickCount).toBe(0)
  const before = renderSnapshots.at(-1)
  expect(before).toBeDefined()

  await userEvent.click(page.getByRole('button', { name: 'Rerender probe' }))
  await expect.element(page.getByText('rerender clicks: 1', { exact: true })).toBeVisible()
  await expect.poll(() => renderSnapshots.at(-1)?.rerenderClickCount).toBe(1)
  const after = renderSnapshots.at(-1)

  expect(after).not.toBe(before)
  expect(after?.zoneRequestStatus).toBe(before?.zoneRequestStatus)
  expect(after?.failedZoneIds).toBe(before?.failedZoneIds)
})

test('useZoneRequestStatus preserves the result and failedZoneIds references across rerenders while a zone stays failed', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  const renderSnapshots: {
    rerenderClickCount: number
    zoneRequestStatus: ZoneRequestStatus
    failedZoneIds: string[]
  }[] = []
  await render(<ZoneRequestStatusViewProbe renderSnapshots={renderSnapshots} />, {
    wrapper: Provider,
  })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.setResponse(ACTIVITY_ZONE_URL, {
    status: 500,
    body: { backlit: '0.4.0', type: 'error', status: 500 },
  })
  await refreshZone('activity')
  await expect
    .element(page.getByText('failed zone IDs: ["activity"]', { exact: true }))
    .toBeVisible()
  await expect.poll(() => renderSnapshots.at(-1)?.failedZoneIds).toEqual(['activity'])
  const before = renderSnapshots.at(-1)
  expect(before).toBeDefined()

  await userEvent.click(page.getByRole('button', { name: 'Rerender probe' }))
  await expect.element(page.getByText('rerender clicks: 1', { exact: true })).toBeVisible()
  await expect.poll(() => renderSnapshots.at(-1)?.rerenderClickCount).toBe(1)
  const after = renderSnapshots.at(-1)

  expect(after).not.toBe(before)
  expect(after?.zoneRequestStatus).toBe(before?.zoneRequestStatus)
  expect(after?.failedZoneIds).toBe(before?.failedZoneIds)
})

test('useZoneRequestStatus outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = render(<BareZoneRequestStatusProbe />)

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
})
