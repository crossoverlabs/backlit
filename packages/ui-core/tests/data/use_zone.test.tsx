import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import {
  ACTIVITY,
  INVOICE,
  invoiceServer,
  note,
  openInvoice,
  PAYMENTS,
  refreshZone,
  success,
  zone,
} from '../helpers/data.tsx'

test('a zone shows the content that its parent sends inline, with no request of its own', async () => {
  const server = invoiceServer()

  await openInvoice(server)

  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(page.getByText('payments state: ready', { exact: true })).toBeVisible()
  expect(server.calls.map((call) => call.url)).toEqual(['/backlit/manifest', INVOICE])
})

test('a refresh of a zone requests "/backlit/zones/invoices/payments/42" with its zone ID', async () => {
  const server = invoiceServer()
  await openInvoice(server)

  await refreshZone('payments')

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  expect(server.callsOf(PAYMENTS).map((call) => call.zoneId)).toEqual(['payments'])
})

test('a refreshed zone gives the state "refreshing" with its old content while the view stays "ready"', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.hold(PAYMENTS)

  await refreshZone('payments')

  await expect.element(page.getByText('payments state: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(page.getByText('view state: ready', { exact: true })).toBeVisible()
})

test('a failed refresh of a zone gives the state "error", and the old content stays', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.answer(PAYMENTS, {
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
  expect(server.callsOf(ACTIVITY)).toEqual([])
})

test('nested zone first, then parent: the request of the parent aborts the request of the nested zone', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.hold(ACTIVITY)
  server.hold(PAYMENTS)
  await refreshZone('activity')
  await expect.poll(() => server.callsOf(ACTIVITY).length).toBe(1)

  await refreshZone('payments')

  await expect
    .poll(() => server.callsOf(ACTIVITY).map((call) => call.signal?.aborted))
    .toEqual([true])
})

test('nested zone first, then parent: the nested zone shows the content of the response of its parent', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.hold(ACTIVITY)
  server.hold(PAYMENTS)
  await refreshZone('activity')
  await expect.poll(() => server.callsOf(ACTIVITY).length).toBe(1)
  await refreshZone('payments')
  await expect.poll(() => server.callsOf(PAYMENTS).length).toBe(1)

  server.release(PAYMENTS)

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity from payments', { exact: true })).toBeVisible()
})

test('parent first, then nested zone: the nested zone keeps the content of its own newer request', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.hold(PAYMENTS)
  server.hold(ACTIVITY)
  await refreshZone('payments')
  await expect.poll(() => server.callsOf(PAYMENTS).length).toBe(1)
  await refreshZone('activity')
  await expect.poll(() => server.callsOf(ACTIVITY).length).toBe(1)
  server.release(ACTIVITY)
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()

  server.release(PAYMENTS)

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('Activity from payments', { exact: true }))
    .not.toBeInTheDocument()
})

test('parent first, then nested zone: a nested zone that is still loading keeps its content when the parent responds', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.hold(PAYMENTS)
  server.hold(ACTIVITY)
  await refreshZone('payments')
  await expect.poll(() => server.callsOf(PAYMENTS).length).toBe(1)
  await refreshZone('activity')
  await expect.poll(() => server.callsOf(ACTIVITY).length).toBe(1)

  server.release(PAYMENTS)

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity state: refreshing', { exact: true })).toBeVisible()
})

test('a second refresh of the same zone aborts the first request, and the zone shows the second response', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.hold(PAYMENTS)
  await refreshZone('payments')
  await expect.poll(() => server.callsOf(PAYMENTS).length).toBe(1)
  server.answer(PAYMENTS, success([zone('payments', [note('Paid $200')])]))

  await refreshZone('payments')
  await expect.poll(() => server.callsOf(PAYMENTS).length).toBe(2)
  server.release(PAYMENTS)

  await expect.element(page.getByText('Paid $200', { exact: true })).toBeVisible()
  expect(server.callsOf(PAYMENTS).map((call) => call.signal?.aborted)).toEqual([true, false])
})

test('a refresh of the view aborts the running request of a zone in its content', async () => {
  const server = invoiceServer()
  await openInvoice(server)
  server.hold(PAYMENTS)
  await refreshZone('payments')
  await expect.poll(() => server.callsOf(PAYMENTS).length).toBe(1)

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect
    .poll(() => server.callsOf(PAYMENTS).map((call) => call.signal?.aborted))
    .toEqual([true])
})

test('with slowAfter 50, a zone gives slow "yes" while its refresh runs longer than 50ms', async () => {
  const server = invoiceServer()
  await openInvoice(server, { slowAfter: 50 })
  await expect.element(page.getByText('payments slow: no', { exact: true })).toBeVisible()
  server.hold(PAYMENTS)

  await refreshZone('payments')

  await expect.element(page.getByText('payments slow: yes', { exact: true })).toBeVisible()
})
