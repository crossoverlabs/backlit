import { expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { moveClock } from '../helpers/clock.ts'
import {
  ACTIVITY_ZONE_URL,
  createDataTestProvider,
  createTestServer,
  INVOICE_VIEW_URL,
  createInvoiceTestServer,
  MANIFEST_RESPONSE,
  note,
  openInvoice,
  PAYMENTS_ZONE_URL,
  refreshZone,
  success,
  ViewProbe,
  zone,
} from '../helpers/data.tsx'

test('a zone shows the content that its parent sends inline, with no request of its own', async () => {
  const server = createInvoiceTestServer()

  await openInvoice(server)

  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(page.getByText('payments state: ready', { exact: true })).toBeVisible()
  expect(server.recordedRequests.map((request) => request.url)).toEqual([
    '/backlit/manifest',
    INVOICE_VIEW_URL,
  ])
})

test('a refresh of a zone requests "/backlit/zones/invoices/payments/42" with its zone ID', async () => {
  const server = createInvoiceTestServer()
  await openInvoice(server)

  await refreshZone('payments')

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  expect(server.requestsForUrl(PAYMENTS_ZONE_URL).map((request) => request.zoneId)).toEqual([
    'payments',
  ])
})

test('a refreshed zone gives the state "refreshing" with its old content while the view stays "ready"', async () => {
  const server = createInvoiceTestServer()
  await openInvoice(server)
  server.delayResponses(PAYMENTS_ZONE_URL)

  await refreshZone('payments')

  await expect.element(page.getByText('payments state: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(page.getByText('view state: ready', { exact: true })).toBeVisible()
})

test('a failed refresh of a zone gives the state "error", and the old content stays', async () => {
  const server = createInvoiceTestServer()
  await openInvoice(server)
  server.setResponse(PAYMENTS_ZONE_URL, {
    status: 500,
    body: { backlit: '0.4.0', type: 'error', status: 500, message: 'The payments service is down' },
  })

  await refreshZone('payments')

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
  const server = createInvoiceTestServer()
  await openInvoice(server)

  await refreshZone('payments')

  await expect.element(page.getByText('Activity from payments', { exact: true })).toBeVisible()
  expect(server.requestsForUrl(ACTIVITY_ZONE_URL)).toEqual([])
})

test('nested zone first, then parent: the request of the parent aborts the request of the nested zone', async () => {
  const server = createInvoiceTestServer()
  await openInvoice(server)
  server.delayResponses(ACTIVITY_ZONE_URL)
  server.delayResponses(PAYMENTS_ZONE_URL)
  await refreshZone('activity')
  await expect.poll(() => server.requestsForUrl(ACTIVITY_ZONE_URL).length).toBe(1)

  await refreshZone('payments')

  await expect
    .poll(() => server.requestsForUrl(ACTIVITY_ZONE_URL).map((request) => request.signal?.aborted))
    .toEqual([true])
})

test('nested zone first, then parent: the nested zone shows the content of the response of its parent', async () => {
  const server = createInvoiceTestServer()
  await openInvoice(server)
  server.delayResponses(ACTIVITY_ZONE_URL)
  server.delayResponses(PAYMENTS_ZONE_URL)
  await refreshZone('activity')
  await expect.poll(() => server.requestsForUrl(ACTIVITY_ZONE_URL).length).toBe(1)
  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS_ZONE_URL).length).toBe(1)

  server.sendNextResponse(PAYMENTS_ZONE_URL)

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity from payments', { exact: true })).toBeVisible()
})

test('parent first, then nested zone: the nested zone keeps the content of its own newer request', async () => {
  const server = createInvoiceTestServer()
  await openInvoice(server)
  server.delayResponses(PAYMENTS_ZONE_URL)
  server.delayResponses(ACTIVITY_ZONE_URL)
  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS_ZONE_URL).length).toBe(1)
  await refreshZone('activity')
  await expect.poll(() => server.requestsForUrl(ACTIVITY_ZONE_URL).length).toBe(1)
  server.sendNextResponse(ACTIVITY_ZONE_URL)
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()

  server.sendNextResponse(PAYMENTS_ZONE_URL)

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('Activity from payments', { exact: true }))
    .not.toBeInTheDocument()
})

test('parent first, then nested zone: a nested zone that is still loading keeps its content when the parent responds', async () => {
  const server = createInvoiceTestServer()
  await openInvoice(server)
  server.delayResponses(PAYMENTS_ZONE_URL)
  server.delayResponses(ACTIVITY_ZONE_URL)
  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS_ZONE_URL).length).toBe(1)
  await refreshZone('activity')
  await expect.poll(() => server.requestsForUrl(ACTIVITY_ZONE_URL).length).toBe(1)

  server.sendNextResponse(PAYMENTS_ZONE_URL)

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity state: refreshing', { exact: true })).toBeVisible()
})

test('a second refresh of the same zone aborts the first request, and the zone shows the second response', async () => {
  const server = createInvoiceTestServer()
  await openInvoice(server)
  server.delayResponses(PAYMENTS_ZONE_URL)
  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS_ZONE_URL).length).toBe(1)
  server.setResponse(PAYMENTS_ZONE_URL, success([zone('payments', [note('Paid $200')])]))

  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS_ZONE_URL).length).toBe(2)
  server.sendNextResponse(PAYMENTS_ZONE_URL)

  await expect.element(page.getByText('Paid $200', { exact: true })).toBeVisible()
  expect(
    server.requestsForUrl(PAYMENTS_ZONE_URL).map((request) => request.signal?.aborted)
  ).toEqual([true, false])
})

test('a refresh of the view aborts the running request of a zone in its content', async () => {
  const server = createInvoiceTestServer()
  await openInvoice(server)
  server.delayResponses(PAYMENTS_ZONE_URL)
  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS_ZONE_URL).length).toBe(1)

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect
    .poll(() => server.requestsForUrl(PAYMENTS_ZONE_URL).map((request) => request.signal?.aborted))
    .toEqual([true])
})

test('a zone gives slow "yes" when its refresh runs for 3000ms, and "no" at 2999ms', async () => {
  const server = createInvoiceTestServer()
  await openInvoice(server)
  server.delayResponses(PAYMENTS_ZONE_URL)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await refreshZone('payments')
  // TanStack Query tells the zone of its request on the fake clock. The zone renders, and starts its timer, before the clock moves on.
  await vi.advanceTimersByTimeAsync(0)

  await moveClock(2999)
  await expect.element(page.getByText('payments slow: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('payments slow: yes', { exact: true })).toBeVisible()
})

test('a refresh of a zone percent-encodes each arg in the path of its request', async () => {
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([zone('payments', [note('Paid $0')], ['a/b'])]),
    '/backlit/zones/invoices/payments/a%2Fb': success([
      zone('payments', [note('Paid $100')], ['a/b']),
    ]),
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await refreshZone('payments')

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
})

test.each([
  ['a success response with no content', { backlit: '0.4.0', type: 'success', status: 200 }],
  [
    'a success response with no zone node',
    { backlit: '0.4.0', type: 'success', status: 200, content: [note('Paid $100')] },
  ],
  ['a refresh response', { backlit: '0.4.0', type: 'refresh', status: 200 }],
])('a refresh of a zone that gives %s leaves the zone "ready" with no content', async (_, body) => {
  const server = createInvoiceTestServer()
  await openInvoice(server)
  server.setResponse(PAYMENTS_ZONE_URL, { body })

  await refreshZone('payments')

  await expect.element(page.getByText('Paid $0', { exact: true })).not.toBeInTheDocument()
  await expect.element(page.getByText('payments state: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Paid $100', { exact: true })).not.toBeInTheDocument()
})

test('a refresh of the view gives its zones the content of its new response', async () => {
  const server = createInvoiceTestServer()
  await openInvoice(server)
  await refreshZone('payments')
  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
})
