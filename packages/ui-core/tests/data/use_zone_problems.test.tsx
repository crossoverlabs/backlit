import { expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { E_MISSING_DATA_PROVIDER, type ZoneProblems } from '../../src/main.ts'
import { moveClock } from '../helpers/clock.ts'
import {
  ACTIVITY,
  BareZoneProblemsProbe,
  card,
  CUSTOMERS,
  dataAt,
  fakeServer,
  FixedViewProbe,
  INVOICE,
  invoiceServer,
  MANIFEST,
  note,
  PAYMENTS,
  RefreshButton,
  refreshZone,
  success,
  SwitchableZoneProblemsProbe,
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

test('useZoneProblems reports a failed direct zone', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server)
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.answer(PAYMENTS, { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } })

  await refreshZone('payments')

  await expect
    .element(page.getByText('problems failed: ["payments"]', { exact: true }))
    .toBeVisible()
})

test('useZoneProblems reports both a failed parent zone and a failed nested zone', async () => {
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

test('useZoneProblems lists a failed zone once when its ID appears in more than one slot', async () => {
  const server = fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([
      card('first', [zone('payments', [note('Paid $0')])]),
      card('second', [zone('payments', [note('Paid copy')])]),
    ]),
    [PAYMENTS]: { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } },
  })
  const { Provider } = dataAt('/invoices/show/42', server)
  await render(
    <>
      <ZoneProblemsViewProbe />
      <RefreshButton label="Reload payments" target={{ zones: ['payments'] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Paid $0', { exact: true }).nth(1)).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Reload payments' }))

  await expect
    .element(page.getByText('problems failed: ["payments"]', { exact: true }))
    .toBeVisible()
})

test('useZoneProblems drops a failed zone from failed while it is retrying', async () => {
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
})

test('useZoneProblems keeps a retried zone out of failed after it succeeds', async () => {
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
  await refreshZone('activity')

  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('problems failed: []', { exact: true })).toBeVisible()
})

test('useZoneProblems reports a failed nested zone added when its parent zone refreshes', async () => {
  const server = fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([zone('payments', [note('Paid $0')])]),
    [PAYMENTS]: success([
      zone('payments', [note('Paid $100'), zone('activity', [note('Activity v1')])]),
    ]),
    [ACTIVITY]: { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } },
  })
  const { Provider } = dataAt('/invoices/show/42', server)
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await refreshZone('payments')
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()

  await refreshZone('activity')

  await expect
    .element(page.getByText('problems failed: ["activity"]', { exact: true }))
    .toBeVisible()
})

test('useZoneProblems stops reporting a failed nested zone removed when its parent zone refreshes', async () => {
  const server = fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([
      zone('payments', [note('Paid $0'), zone('activity', [note('Activity v1')])]),
    ]),
    [PAYMENTS]: success([zone('payments', [note('Paid $100')])]),
    [ACTIVITY]: { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } },
  })
  const { Provider } = dataAt('/invoices/show/42', server)
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await refreshZone('activity')
  await expect
    .element(page.getByText('problems failed: ["activity"]', { exact: true }))
    .toBeVisible()

  await refreshZone('payments')

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('problems failed: []', { exact: true })).toBeVisible()
})

test('useZoneProblems ignores a failed zone outside its content tree', async () => {
  const server = fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([zone('payments', [note('Paid $0')])]),
    [CUSTOMERS]: success([zone('activity', [note('Customer activity')])]),
    [ACTIVITY]: { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } },
  })
  const { Provider } = dataAt('/invoices/show/42', server)
  await render(
    <>
      <ZoneProblemsViewProbe />
      <FixedViewProbe name="customers" address={{ resource: 'customers', view: 'index' }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Customer activity', { exact: true })).toBeVisible()

  await refreshZone('activity')
  await expect.element(page.getByText('activity state: error', { exact: true })).toBeVisible()

  await expect.element(page.getByText('problems failed: []', { exact: true })).toBeVisible()
})

test('useZoneProblems ignores a slow zone outside its content tree', async () => {
  const server = fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([zone('payments', [note('Paid $0')])]),
    [CUSTOMERS]: success([zone('activity', [note('Customer activity')])]),
    [ACTIVITY]: success([zone('activity', [note('Customer activity v2')])]),
  })
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfterMilliseconds: 1000 })
  await render(
    <>
      <ZoneProblemsViewProbe />
      <FixedViewProbe name="customers" address={{ resource: 'customers', view: 'index' }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Customer activity', { exact: true })).toBeVisible()
  server.hold(ACTIVITY)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  vi.useRealTimers()

  await expect.element(page.getByText('activity slow: yes', { exact: true })).toBeVisible()
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
})

test('useZoneProblems gives slow "no" at 2999ms and "yes" at 3000ms', async () => {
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
  const startedAt = server.callsOf(ACTIVITY).at(-1)?.at ?? 0

  await moveClock(startedAt + 3000 - Date.now() - 1)
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()
})

test('useZoneProblems resets slow to "no" when a slow zone succeeds', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfterMilliseconds: 1000 })
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.hold(ACTIVITY)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()

  server.release(ACTIVITY)

  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
})

test('useZoneProblems resets slow to "no" when a slow zone fails', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfterMilliseconds: 1000 })
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.answer(ACTIVITY, { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } })
  server.hold(ACTIVITY)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()

  server.release(ACTIVITY)

  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('problems failed: ["activity"]', { exact: true }))
    .toBeVisible()
})

test('useZoneProblems measures slow from the earliest started zone even when it appears later in the tree', async () => {
  const server = fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([
      zone('payments', [note('Paid $0')]),
      zone('activity', [note('Activity v1')]),
    ]),
    [PAYMENTS]: success([zone('payments', [note('Paid $100')])]),
    [ACTIVITY]: success([zone('activity', [note('Activity v2')])]),
  })
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfterMilliseconds: 2000 })
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.hold(PAYMENTS)
  server.hold(ACTIVITY)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  const activityStartedAt = server.callsOf(ACTIVITY).at(-1)?.at ?? 0
  await moveClock(600)
  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)

  const remaining = activityStartedAt + 2000 - Date.now()
  await moveClock(remaining - 1)
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()
})

test('the slow flag clears until the remaining zone reaches the threshold', async () => {
  const server = fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([
      zone('payments', [note('Paid $0')]),
      zone('activity', [note('Activity v1')]),
    ]),
    [PAYMENTS]: success([zone('payments', [note('Paid $100')])]),
    [ACTIVITY]: success([zone('activity', [note('Activity v2')])]),
  })
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfterMilliseconds: 2000 })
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
  const paymentsStartedAt = server.callsOf(PAYMENTS).at(-1)?.at ?? 0
  await moveClock(600)
  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  const activityStartedAt = server.callsOf(ACTIVITY).at(-1)?.at ?? 0

  await moveClock(paymentsStartedAt + 2000 - Date.now())
  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()

  server.release(PAYMENTS)
  await moveClock(0)
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()

  await moveClock(activityStartedAt + 2000 - Date.now() - 1)
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()
})

test('the slow flag stays set when another zone is already slow', async () => {
  const server = fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([
      zone('payments', [note('Paid $0')]),
      zone('activity', [note('Activity v1')]),
    ]),
    [PAYMENTS]: success([zone('payments', [note('Paid $100')])]),
    [ACTIVITY]: success([zone('activity', [note('Activity v2')])]),
  })
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfterMilliseconds: 1000 })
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

test('a second refresh of the same zone measures slow from the second request after aborting the first', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfterMilliseconds: 2000 })
  await render(<ZoneProblemsViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.hold(ACTIVITY)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(800)
  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  const secondStartedAt = server.callsOf(ACTIVITY).at(-1)?.at ?? 0

  await moveClock(secondStartedAt + 2000 - Date.now() - 1)
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()
})

test('useZoneProblems resets slow to "no" when a parent zone refresh removes a slow nested zone', async () => {
  const server = fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([
      zone('payments', [note('Paid $0'), zone('activity', [note('Activity v1')])]),
    ]),
    [PAYMENTS]: success([zone('payments', [note('Paid $100')])]),
    [ACTIVITY]: success([zone('activity', [note('Activity v2')])]),
  })
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfterMilliseconds: 1000 })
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
  await refreshZone('activity')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()

  server.release(PAYMENTS)
  vi.useRealTimers()

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
})

test('useZoneProblems resets slow to "no" when navigating away from a view whose zone is already slow', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfterMilliseconds: 1000 })
  await render(<ZoneProblemsViewProbe links={['/customers/index']} />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.hold(PAYMENTS)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))
  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()

  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
})

test('useZoneProblems reports a slow request when the new content includes an already slow zone', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfterMilliseconds: 1000 })
  await render(<SwitchableZoneProblemsProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.hold(PAYMENTS)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  await expect.element(page.getByText('payments slow: yes', { exact: true })).toBeVisible()
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Toggle problems' }))
  await moveClock(0)
  vi.useRealTimers()

  await expect.element(page.getByText('problems slow: yes', { exact: true })).toBeVisible()
})

test('useZoneProblems cancels a pending slow timer when navigating to another view', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfterMilliseconds: 1000 })
  await render(<ZoneProblemsViewProbe links={['/customers/index']} />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.hold(PAYMENTS)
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

  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
})

test('useZoneProblems unsubscribes from zones of an earlier view after navigating away', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server, { slowAfterMilliseconds: 1000 })
  await render(
    <>
      <ZoneProblemsViewProbe links={['/customers/index']} />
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
  server.hold(PAYMENTS)
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })

  await refreshZone('payments')
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  vi.useRealTimers()

  await expect.element(page.getByText('payments slow: yes', { exact: true })).toBeVisible()
  await expect.element(page.getByText('problems slow: no', { exact: true })).toBeVisible()
})

test('useZoneProblems keeps the same object and failed array references across caller re-renders when no zone has failed', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server)
  const records: { renders: number; problems: ZoneProblems; failed: string[] }[] = []
  await render(<ZoneProblemsViewProbe records={records} />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  await expect.poll(() => records.at(-1)?.renders).toBe(0)
  const before = records.at(-1)
  expect(before).toBeDefined()

  await userEvent.click(page.getByRole('button', { name: 'Rerender probe' }))
  await expect.element(page.getByText('probe renders: 1', { exact: true })).toBeVisible()
  await expect.poll(() => records.at(-1)?.renders).toBe(1)
  const after = records.at(-1)

  expect(after).not.toBe(before)
  expect(after?.problems).toBe(before?.problems)
  expect(after?.failed).toBe(before?.failed)
})

test('useZoneProblems keeps the same object and failed array references across caller re-renders while a zone stays failed', async () => {
  const server = invoiceServer()
  const { Provider } = dataAt('/invoices/show/42', server)
  const records: { renders: number; problems: ZoneProblems; failed: string[] }[] = []
  await render(<ZoneProblemsViewProbe records={records} />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
  server.answer(ACTIVITY, { status: 500, body: { backlit: '0.4.0', type: 'error', status: 500 } })
  await refreshZone('activity')
  await expect
    .element(page.getByText('problems failed: ["activity"]', { exact: true }))
    .toBeVisible()
  await expect.poll(() => records.at(-1)?.failed).toEqual(['activity'])
  const before = records.at(-1)
  expect(before).toBeDefined()

  await userEvent.click(page.getByRole('button', { name: 'Rerender probe' }))
  await expect.element(page.getByText('probe renders: 1', { exact: true })).toBeVisible()
  await expect.poll(() => records.at(-1)?.renders).toBe(1)
  const after = records.at(-1)

  expect(after).not.toBe(before)
  expect(after?.problems).toBe(before?.problems)
  expect(after?.failed).toBe(before?.failed)
})

test('useZoneProblems outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = render(<BareZoneProblemsProbe />)

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
})
