import { expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { moveClock } from '../helpers/clock.ts'
import {
  ACTIVITY,
  createDataTestProvider,
  createTestServer,
  INVOICE,
  invoiceServer,
  MANIFEST,
  note,
  openInvoice,
  PAYMENTS,
  refreshZone,
  success,
  ViewProbe,
  zone,
} from '../helpers/data.tsx'

test('a zone shows the content that its parent sends inline, with no request of its own', async () => {
  const server = invoiceServer()

  await openInvoice(server)

  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(page.getByText('payments state: ready', { exact: true })).toBeVisible()
  expect(server.recordedRequests.map((call) => call.url)).toEqual(['/backlit/manifest', INVOICE])
})

test('a refresh of a zone requests "/backlit/zones/invoices/payments/42" with its zone ID', async () => {
  const server = invoiceServer()
  await openInvoice(server)

  await refreshZone('payments')

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  expect(server.requestsForUrl(PAYMENTS).map((call) => call.zoneId)).toEqual(['payments'])
})

test('a refreshed zone gives the state "refreshing" with its old content while the view stays "ready"', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.delayResponses(PAYMENTS)

  await refreshZone('payments')

  await expect.element(page.getByText('payments state: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(page.getByText('view state: ready', { exact: true })).toBeVisible()
})

test('a failed refresh of a zone gives the state "error", and the old content stays', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.setResponse(PAYMENTS, {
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
  const server = invoiceServer()
  await openInvoice(server)

  await refreshZone('payments')

  await expect.element(page.getByText('Activity from payments', { exact: true })).toBeVisible()
  expect(server.requestsForUrl(ACTIVITY)).toEqual([])
})

test('nested zone first, then parent: the request of the parent aborts the request of the nested zone', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.delayResponses(ACTIVITY)
  server.delayResponses(PAYMENTS)
  await refreshZone('activity')
  await expect.poll(() => server.requestsForUrl(ACTIVITY).length).toBe(1)

  await refreshZone('payments')

  await expect
    .poll(() => server.requestsForUrl(ACTIVITY).map((call) => call.signal?.aborted))
    .toEqual([true])
})

test('nested zone first, then parent: the nested zone shows the content of the response of its parent', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.delayResponses(ACTIVITY)
  server.delayResponses(PAYMENTS)
  await refreshZone('activity')
  await expect.poll(() => server.requestsForUrl(ACTIVITY).length).toBe(1)
  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS).length).toBe(1)

  server.sendNextResponse(PAYMENTS)

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity from payments', { exact: true })).toBeVisible()
})

test('parent first, then nested zone: the nested zone keeps the content of its own newer request', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.delayResponses(PAYMENTS)
  server.delayResponses(ACTIVITY)
  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS).length).toBe(1)
  await refreshZone('activity')
  await expect.poll(() => server.requestsForUrl(ACTIVITY).length).toBe(1)
  server.sendNextResponse(ACTIVITY)
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()

  server.sendNextResponse(PAYMENTS)

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('Activity from payments', { exact: true }))
    .not.toBeInTheDocument()
})

test('parent first, then nested zone: a nested zone that is still loading keeps its content when the parent responds', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.delayResponses(PAYMENTS)
  server.delayResponses(ACTIVITY)
  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS).length).toBe(1)
  await refreshZone('activity')
  await expect.poll(() => server.requestsForUrl(ACTIVITY).length).toBe(1)

  server.sendNextResponse(PAYMENTS)

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity state: refreshing', { exact: true })).toBeVisible()
})

test('a second refresh of the same zone aborts the first request, and the zone shows the second response', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.delayResponses(PAYMENTS)
  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS).length).toBe(1)
  server.setResponse(PAYMENTS, success([zone('payments', [note('Paid $200')])]))

  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS).length).toBe(2)
  server.sendNextResponse(PAYMENTS)

  await expect.element(page.getByText('Paid $200', { exact: true })).toBeVisible()
  expect(server.requestsForUrl(PAYMENTS).map((call) => call.signal?.aborted)).toEqual([true, false])
})

test('a refresh of the view aborts the running request of a zone in its content', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.delayResponses(PAYMENTS)
  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS).length).toBe(1)

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect
    .poll(() => server.requestsForUrl(PAYMENTS).map((call) => call.signal?.aborted))
    .toEqual([true])
})

test('a zone gives slow "yes" when its refresh runs for 3000ms, and "no" at 2999ms', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.delayResponses(PAYMENTS)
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
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([zone('payments', [note('Paid $0')], ['a/b'])]),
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
  const server = invoiceServer()
  await openInvoice(server)
  server.setResponse(PAYMENTS, { body })

  await refreshZone('payments')

  await expect.element(page.getByText('Paid $0', { exact: true })).not.toBeInTheDocument()
  await expect.element(page.getByText('payments state: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Paid $100', { exact: true })).not.toBeInTheDocument()
})

test('a refresh of the view gives its zones the content of its new response', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  await refreshZone('payments')
  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
})
