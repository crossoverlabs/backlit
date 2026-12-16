import { expect, onTestFinished, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { E_MISSING_DATA_PROVIDER, type ZoneProblems } from '../../src/main.ts'
import { moveClock } from '../helpers/clock.ts'
import {
  ACTIVITY,
  BareZoneProblemsProbe,
  card,
  dataAt,
  fakeServer,
  INVOICE,
  invoiceServer,
  MANIFEST,
  note,
  PAYMENTS,
  refreshZone,
  success,
  zone,
  ZoneProblemsViewProbe,
} from '../helpers/data.tsx'

test('useZoneProblems gives empty failed and slow "no" when every zone is ready', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server)

  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()

  await expect.element(page.getByText('problems failed: []', { exact: true })).toBeVisible()
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
})

test('useZoneProblems reports a failed direct zone and a failed nested zone at any depth', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server)
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.answer(PAYMENTS, { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } })
  server.answer(ACTIVITY, { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } })

  await refreshZone('payments')
  await expect
    .element(page.getByText('problems failed: ["payments"]', { exact: true }))
    .toBeVisible()

  await refreshZone('activity')
  await expect
    .element(page.getByText('problems failed: ["payments","activity"]', { exact: true }))
    .toBeVisible()
})

test('useZoneProblems finds a failed zone nested inside a block slot', async () => {
  const server = fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([card('summary', [zone('payments', [note('Paid $0')])])]),
    [PAYMENTS]: { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } },
  })
  const { Provider } = dataAt('/invoices/show/42', server)
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await refreshZone('payments')

  await expect
    .element(page.getByText('problems failed: ["payments"]', { exact: true }))
    .toBeVisible()
})

test('useZoneProblems drops a failed zone from failed while it retries and after it recovers', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server)
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.answer(ACTIVITY, { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } })
  await refreshZone('activity')
  await expect
    .element(page.getByText('problems failed: ["activity"]', { exact: true }))
    .toBeVisible()

  server.answer(ACTIVITY, success([zone('activity', [note('Activity v2')])]))
  server.hold(ACTIVITY)
  await refreshZone('activity')

  await expect.element(page.getByText('problems failed: []', { exact: true })).toBeVisible()

  server.release(ACTIVITY)
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('problems failed: []', { exact: true })).toBeVisible()
})

test('useZoneProblems gives slow "no" at 2999ms, "yes" at 3000ms, and "no" once the zone finishes', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server)
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.hold(ACTIVITY)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)

  await moveClock(2999)
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()

  server.release(ACTIVITY)
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
})

test('when an earlier slow zone finishes before a later zone reaches slowAfter, slow resets until the later zone reaches slowAfter', async () => {
  const server = fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([
      zone('payments', [note('Paid $0')]),
      zone('activity', [note('Activity v1')]),
    ]),
    [PAYMENTS]: success([zone('payments', [note('Paid $100')])]),
    [ACTIVITY]: success([zone('activity', [note('Activity v2')])]),
  })
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfter: 1000 })
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.hold(PAYMENTS)
  server.hold(ACTIVITY)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(400)
  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(600)
  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()

  server.release(PAYMENTS)
  await moveClock(0)
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()

  await moveClock(399)
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()
})

test('when an earlier slow zone finishes while a later zone is already past slowAfter, slow stays "yes"', async () => {
  const server = fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([
      zone('payments', [note('Paid $0')]),
      zone('activity', [note('Activity v1')]),
    ]),
    [PAYMENTS]: success([zone('payments', [note('Paid $100')])]),
    [ACTIVITY]: success([zone('activity', [note('Activity v2')])]),
  })
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfter: 1000 })
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.hold(PAYMENTS)
  server.hold(ACTIVITY)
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
  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()

  server.release(PAYMENTS)
  await moveClock(0)
  vi.useRealTimers()

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()
})

test('useZoneProblems keeps the same object reference during a fast zone refresh', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server)
  const references: ZoneProblems[] = []
  await render(<ZoneProblemsViewProbe references={references} />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  const countBefore = references.length

  await refreshZone('activity')
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()

  expect(references.length).toBe(countBefore)
})

test('useZoneProblems outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = render(<BareZoneProblemsProbe />)

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
})
