import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { BacklitView, Slot } from '../src/main.ts'
import { axeViolations } from './helpers/axe.ts'
import {
  backlitAt,
  fakeServer,
  moveClock,
  RefreshButton,
  startFakeClock,
  success,
} from './helpers/backlit_server.tsx'
import { noteBlock } from './helpers/blocks.tsx'
import { elementBySlot, elementByZoneId } from './helpers/slots.ts'
import {
  ACTIVITY_ZONE_ID,
  ACTIVITY_ZONE_URL,
  editorBlock,
  HOME_VIEW_URL,
  INVOICE_VIEW_URL,
  invoiceViewServer,
  invoiceZone,
  navLinkBlock,
  NOTES_ZONE_ID,
  NOTES_ZONE_URL,
  PAYMENTS_ZONE_ID,
  PAYMENTS_ZONE_URL,
  stateProbeBlock,
  viewTestComponents,
} from './helpers/view_blocks.tsx'

test('BacklitView renders the blocks and nested zones of the current location with no h1 title', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Paid $0' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await expect.element(page.getByRole('heading', { level: 1 })).not.toBeInTheDocument()
})

test('BacklitView renders the manifest home view at "/"', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
})

test('BacklitView shows an empty content area with data-state="loading" and no skeleton during first load', async () => {
  const server = invoiceViewServer()
  server.hold(INVOICE_VIEW_URL)
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })

  const view = page.elementLocator(elementBySlot('view'))
  await expect.element(view).toHaveAttribute('data-state', 'loading')
  await expect.element(view).not.toHaveAttribute('aria-busy')
  await expect.element(page.elementLocator(elementBySlot('view-content'))).toBeEmptyDOMElement()
  await expect.element(page.getByRole('status')).not.toBeInTheDocument()
})

test('BacklitView sets data-state="ready" and clears aria-busy once loaded', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()

  const view = page.elementLocator(elementBySlot('view'))
  await expect.element(view).toHaveAttribute('data-state', 'ready')
  await expect.element(view).not.toHaveAttribute('aria-busy')
})

test('BacklitView writes data-state="refreshing", sets aria-busy="true", keeps old content, and fades view-content while refreshing', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh view" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  server.hold(INVOICE_VIEW_URL)

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  const view = page.elementLocator(elementBySlot('view'))
  await expect.element(view).toHaveAttribute('data-state', 'refreshing')
  await expect.element(view).toHaveAttribute('aria-busy', 'true')
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  expect(getComputedStyle(elementBySlot('view-content')).opacity).toBe('0.7')
})

test('a refreshing zone keeps display: contents, sets its own data-state and aria-busy, keeps old content, and fades its direct children', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh payments" target={{ zones: [PAYMENTS_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Paid $0' })).toBeVisible()
  server.hold(PAYMENTS_ZONE_URL)

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  const paymentsZone = elementByZoneId(PAYMENTS_ZONE_ID)
  await expect
    .element(page.elementLocator(paymentsZone))
    .toHaveAttribute('data-state', 'refreshing')
  await expect.element(page.elementLocator(paymentsZone)).toHaveAttribute('aria-busy', 'true')
  expect(getComputedStyle(paymentsZone).display).toBe('contents')
  const firstChild = paymentsZone.firstElementChild
  expect(firstChild).not.toBeNull()
  if (firstChild !== null) {
    expect(getComputedStyle(firstChild).opacity).toBe('0.7')
  }
  await expect.element(page.getByRole('heading', { name: 'Paid $0' })).toBeVisible()
  await expect
    .element(page.elementLocator(elementBySlot('view')))
    .toHaveAttribute('data-state', 'ready')
})

test('a nested zone keeps its own data-state="ready" and no aria-busy while its parent zone is refreshing', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh payments" target={{ zones: [PAYMENTS_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  server.hold(PAYMENTS_ZONE_URL)

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect
    .element(page.elementLocator(elementByZoneId(PAYMENTS_ZONE_ID)))
    .toHaveAttribute('data-state', 'refreshing')
  const activityZone = page.elementLocator(elementByZoneId(ACTIVITY_ZONE_ID))
  await expect.element(activityZone).toHaveAttribute('data-state', 'ready')
  await expect.element(activityZone).not.toHaveAttribute('aria-busy')
})

test('first-load 404 shows "Page not found", code 404, and "Go to home" link that opens the home view', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/999', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect.element(alert.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await expect
    .element(
      alert.getByText('The page you asked for does not exist or has moved.', { exact: true })
    )
    .toBeVisible()
  await expect.element(alert.getByText('404', { exact: true })).toBeVisible()

  await userEvent.click(alert.getByRole('link', { name: 'Go to home' }))

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
})

test('first-load 404 under basePath "/admin" links "Go to home" to the home view under "/admin"', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/admin/invoices/show/999', {
    fetch: server.fetch,
    basePath: '/admin',
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Go to home' }))

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
})

test('first-load 404 uses the server message in place of the default description', async () => {
  const server = invoiceViewServer()
  server.fail('/backlit/views/invoices/show/999', 404, 'Invoice 999 does not exist.')
  const { Provider } = backlitAt('/invoices/show/999', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await expect.element(page.getByText('Invoice 999 does not exist.', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('The page you asked for does not exist or has moved.', { exact: true }))
    .not.toBeInTheDocument()
})

test('first-load network failure shows "Cannot reach the server" and "Try again" reloads the view', async () => {
  const server = invoiceViewServer()
  server.offline(INVOICE_VIEW_URL)
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })

  const alert = page.getByRole('alert')
  await expect
    .element(alert.getByRole('heading', { name: 'Cannot reach the server' }))
    .toBeVisible()
  await expect
    .element(alert.getByText('Check your connection and try again.', { exact: true }))
    .toBeVisible()
  await expect.element(alert.getByText('No response', { exact: true })).toBeVisible()

  server.set(INVOICE_VIEW_URL, success([noteBlock('Invoice 42 restored')]))
  await userEvent.click(alert.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Invoice 42 restored' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
})

test('first-load 500 shows "This page did not load", code 500, and "Try again" reloads the view', async () => {
  const server = invoiceViewServer()
  server.fail(INVOICE_VIEW_URL, 500)
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })

  const alert = page.getByRole('alert')
  await expect.element(alert.getByRole('heading', { name: 'This page did not load' })).toBeVisible()
  await expect
    .element(alert.getByText('The server returned an unexpected error.', { exact: true }))
    .toBeVisible()
  await expect.element(alert.getByText('500', { exact: true })).toBeVisible()

  server.set(INVOICE_VIEW_URL, success([noteBlock('Invoice 42 loaded')]))
  await userEvent.click(alert.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Invoice 42 loaded' })).toBeVisible()
})

test('first-load 403 uses the server message in place of the default description', async () => {
  const server = invoiceViewServer()
  server.fail(INVOICE_VIEW_URL, 403, 'You cannot view this invoice.')
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'This page did not load' })).toBeVisible()
  await expect
    .element(page.getByText('You cannot view this invoice.', { exact: true }))
    .toBeVisible()
  await expect.element(page.getByText('403', { exact: true })).toBeVisible()
})

test('navigating from a loaded view to a 404 view shows the full-area "Page not found" error', async () => {
  const server = fakeServer({
    [HOME_VIEW_URL]: success([
      noteBlock('All invoices'),
      navLinkBlock('Missing invoice', '/invoices/show/999'),
    ]),
  })
  const { Provider } = backlitAt('/invoices/index', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Missing invoice' }))

  await expect.element(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'All invoices' })).not.toBeInTheDocument()
})

test('a failed view refresh keeps old content, shows one floating alert with no HTTP status, and "Try again" reloads the view', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh view" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  server.fail(INVOICE_VIEW_URL, 502)

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect.element(alert.getByText('This page did not refresh.', { exact: true })).toBeVisible()
  await expect
    .element(alert.getByText('It shows the data from before.', { exact: true }))
    .toBeVisible()
  await expect.element(alert).not.toHaveTextContent(/502/)
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  await expect
    .element(page.elementLocator(elementBySlot('view')))
    .toHaveAttribute('data-state', 'error')

  server.set(INVOICE_VIEW_URL, success([noteBlock('Invoice 42 refreshed')]))
  await userEvent.click(alert.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Invoice 42 refreshed' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
})

test('a failed nested zone keeps its old content and data-state="error", shows one singular alert, and "Try again" reloads only that zone', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh activity" target={{ zones: [ACTIVITY_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  server.fail(ACTIVITY_ZONE_URL, 500)

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect
    .element(alert.getByText('Part of this page did not refresh.', { exact: true }))
    .toBeVisible()
  await expect
    .element(alert.getByText('It shows the data from before.', { exact: true }))
    .toBeVisible()
  await expect.element(alert).not.toHaveTextContent(/500/)
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await expect
    .element(page.elementLocator(elementByZoneId(ACTIVITY_ZONE_ID)))
    .toHaveAttribute('data-state', 'error')

  server.set(
    ACTIVITY_ZONE_URL,
    success([invoiceZone('activity', [noteBlock('Activity recovered')])])
  )
  const callsBefore = server.calls.length
  await userEvent.click(alert.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Activity recovered' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  expect(server.calls.slice(callsBefore)).toEqual([ACTIVITY_ZONE_URL])
})

test('two failed zones show one alert with their count and "Try again" reloads only those failed zones', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh activity" target={{ zones: [ACTIVITY_ZONE_ID] }} />
      <RefreshButton label="Refresh notes" target={{ zones: [NOTES_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  server.fail(ACTIVITY_ZONE_URL, 500)
  server.fail(NOTES_ZONE_URL, 503)

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))

  const alerts = page.getByRole('alert')
  await expect.element(alerts).toBeVisible()
  await expect
    .element(alerts.getByText('2 parts of this page did not refresh.', { exact: true }))
    .toBeVisible()
  await expect
    .element(alerts.getByText('It shows the data from before.', { exact: true }))
    .toBeVisible()
  await expect
    .element(page.elementLocator(elementByZoneId(ACTIVITY_ZONE_ID)))
    .toHaveAttribute('data-state', 'error')
  await expect
    .element(page.elementLocator(elementByZoneId(NOTES_ZONE_ID)))
    .toHaveAttribute('data-state', 'error')

  server.set(ACTIVITY_ZONE_URL, success([invoiceZone('activity', [noteBlock('Activity v2')])]))
  server.set(NOTES_ZONE_URL, success([invoiceZone('notes', [noteBlock('Notes v2')])]))
  const callsBefore = server.calls.length
  await userEvent.click(alerts.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Activity v2' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Notes v2' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  expect(server.calls.slice(callsBefore).toSorted()).toEqual(
    [ACTIVITY_ZONE_URL, NOTES_ZONE_URL].toSorted()
  )
})

test('blocks and zones keep their DOM nodes, unsaved text, position, and focus while the alert comes and goes', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh activity" target={{ zones: [ACTIVITY_ZONE_ID] }} />
      <RefreshButton label="Refresh notes" target={{ zones: [NOTES_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  const customer = page.getByLabelText('Customer')
  await expect.element(customer).toBeVisible()
  await userEvent.clear(customer)
  await userEvent.type(customer, 'Typed, not saved')

  const inputElementBefore = customer.element()
  const rectBefore = inputElementBefore.getBoundingClientRect()
  const activityNodeBefore = elementByZoneId(ACTIVITY_ZONE_ID)
  const notesNodeBefore = elementByZoneId(NOTES_ZONE_ID)

  server.fail(ACTIVITY_ZONE_URL, 500)
  server.fail(NOTES_ZONE_URL, 500)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('2 parts of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  expect(customer.element()).toBe(inputElementBefore)
  expect(elementByZoneId(ACTIVITY_ZONE_ID)).toBe(activityNodeBefore)
  expect(elementByZoneId(NOTES_ZONE_ID)).toBe(notesNodeBefore)
  await expect.element(customer).toHaveValue('Typed, not saved')
  const rectWithAlert = customer.element().getBoundingClientRect()
  expect(rectWithAlert.top).toBe(rectBefore.top)
  expect(rectWithAlert.left).toBe(rectBefore.left)

  server.set(ACTIVITY_ZONE_URL, success([invoiceZone('activity', [noteBlock('Activity v2')])]))
  server.set(NOTES_ZONE_URL, success([invoiceZone('notes', [noteBlock('Notes v2')])]))
  server.hold(ACTIVITY_ZONE_URL)
  server.hold(NOTES_ZONE_URL)
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))
  await userEvent.click(customer)
  await expect.element(customer).toHaveFocus()

  server.unhold(ACTIVITY_ZONE_URL)
  server.unhold(NOTES_ZONE_URL)
  await expect.element(page.getByRole('heading', { name: 'Activity v2' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()

  expect(customer.element()).toBe(inputElementBefore)
  expect(elementByZoneId(ACTIVITY_ZONE_ID)).toBe(activityNodeBefore)
  expect(elementByZoneId(NOTES_ZONE_ID)).toBe(notesNodeBefore)
  await expect.element(customer).toHaveValue('Typed, not saved')
  await expect.element(customer).toHaveFocus()
  const rectAfter = customer.element().getBoundingClientRect()
  expect(rectAfter.top).toBe(rectBefore.top)
  expect(rectAfter.left).toBe(rectBefore.left)
})

test('BacklitView does not remount blocks when the view content refreshes', async () => {
  const server = fakeServer({
    [INVOICE_VIEW_URL]: success([noteBlock('Version 1'), editorBlock('Customer', 'Northwind')]),
  })
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh view" />
    </>,
    { wrapper: Provider }
  )
  const customer = page.getByLabelText('Customer')
  await expect.element(customer).toBeVisible()
  await userEvent.clear(customer)
  await userEvent.type(customer, 'Unsaved draft')
  const inputNodeBefore = customer.element()

  server.set(
    INVOICE_VIEW_URL,
    success([noteBlock('Version 2'), editorBlock('Customer', 'Server value')])
  )
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByRole('heading', { name: 'Version 2' })).toBeVisible()
  expect(customer.element()).toBe(inputNodeBefore)
  await expect.element(customer).toHaveValue('Unsaved draft')
})

test('first-load slow status shows "This page is taking longer than usual" with role="status" at slowAfter', async () => {
  startFakeClock()
  const server = invoiceViewServer()
  server.hold(INVOICE_VIEW_URL)
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    slowAfter: 1000,
    components: viewTestComponents,
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.poll(() => server.callsOf(INVOICE_VIEW_URL).length).toBe(1)
  const startedAt = server.callsOf(INVOICE_VIEW_URL).at(-1)?.at ?? 0

  await moveClock(startedAt + 1000 - Date.now() - 1)
  await expect.element(page.getByRole('status')).not.toBeInTheDocument()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  const status = page.getByRole('status')
  await expect.element(status).toBeVisible()
  await expect.element(status).toHaveTextContent('This page is taking longer than usual')
})

test('a slow view refresh shows "This page is taking longer than usual" over the kept content', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    slowAfter: 1000,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh view" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  server.hold(INVOICE_VIEW_URL)
  startFakeClock()

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  await vi.advanceTimersByTimeAsync(0)
  const startedAt = server.callsOf(INVOICE_VIEW_URL).at(-1)?.at ?? 0

  await moveClock(startedAt + 1000 - Date.now() - 1)
  await expect.element(page.getByRole('status')).not.toBeInTheDocument()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  const status = page.getByRole('status')
  await expect.element(status).toBeVisible()
  await expect.element(status).toHaveTextContent('This page is taking longer than usual')
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
})

test('a slow nested zone refresh shows "Part of this page is taking longer than usual" with role="status"', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    slowAfter: 1000,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh activity" target={{ zones: [ACTIVITY_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  server.hold(ACTIVITY_ZONE_URL)
  startFakeClock()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  const startedAt = server.callsOf(ACTIVITY_ZONE_URL).at(-1)?.at ?? 0

  await moveClock(startedAt + 1000 - Date.now() - 1)
  await expect.element(page.getByRole('status')).not.toBeInTheDocument()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  const status = page.getByRole('status')
  await expect.element(status).toBeVisible()
  await expect.element(status).toHaveTextContent('Part of this page is taking longer than usual')
})

test('a refresh alert wins over a slow status', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    slowAfter: 1000,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh notes" target={{ zones: [NOTES_ZONE_ID] }} />
      <RefreshButton label="Refresh activity" target={{ zones: [ACTIVITY_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  server.fail(NOTES_ZONE_URL, 500)
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('Part of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  server.hold(ACTIVITY_ZONE_URL)
  startFakeClock()
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  vi.useRealTimers()

  await expect
    .element(
      page.getByRole('alert').getByText('Part of this page did not refresh.', { exact: true })
    )
    .toBeVisible()
  await expect.element(page.getByRole('status')).not.toBeInTheDocument()
})

test('a block outside any zone reads useViewState() and receives null from useZoneState()', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh view" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('page view: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('page zone: none', { exact: true })).toBeVisible()

  server.hold(INVOICE_VIEW_URL)
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('page view: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('page zone: none', { exact: true })).toBeVisible()
})

test('useZoneState gives "refreshing" to a nested zone when its parent zone is refreshing', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh payments" target={{ zones: [PAYMENTS_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('payments zone: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()

  server.hold(PAYMENTS_ZONE_URL)
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('payments zone: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('notes zone: ready', { exact: true })).toBeVisible()
})

test('useZoneState gives "refreshing" to zones when the parent view is refreshing', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh view" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()

  server.hold(INVOICE_VIEW_URL)
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('payments zone: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: refreshing', { exact: true })).toBeVisible()
})

test('useZoneState gives "refreshing" only to the nested zone when only the nested zone refreshes', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh activity" target={{ zones: [ACTIVITY_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()

  server.hold(ACTIVITY_ZONE_URL)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  await expect.element(page.getByText('payments zone: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: refreshing', { exact: true })).toBeVisible()
})

test('useZoneState gives "error" only to the failed zone while its parent stays "ready"', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh activity" target={{ zones: [ACTIVITY_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()
  server.fail(ACTIVITY_ZONE_URL, 500)

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  await expect.element(page.getByText('payments zone: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: error', { exact: true })).toBeVisible()
})

test('useViewState defaults to "ready" and useZoneState defaults to null outside BacklitView', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<Slot nodes={[stateProbeBlock('standalone')]} />, { wrapper: Provider })

  await expect.element(page.getByText('standalone view: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('standalone zone: none', { exact: true })).toBeVisible()
})

test('ready BacklitView has no axe-core violations', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test.each([
  {
    label: '404',
    setup: (server: ReturnType<typeof invoiceViewServer>) => server.fail(INVOICE_VIEW_URL, 404),
  },
  {
    label: '500',
    setup: (server: ReturnType<typeof invoiceViewServer>) => server.fail(INVOICE_VIEW_URL, 500),
  },
  {
    label: 'offline',
    setup: (server: ReturnType<typeof invoiceViewServer>) => server.offline(INVOICE_VIEW_URL),
  },
])('first-load $label error state has no axe-core violations', async ({ setup }) => {
  const server = invoiceViewServer()
  setup(server)
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('alert')).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('floating refresh alert over server content has no axe-core violations', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh activity" target={{ zones: [ACTIVITY_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  server.fail(ACTIVITY_ZONE_URL, 500)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect.element(page.getByRole('alert')).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('first-load slow status has no axe-core violations', async () => {
  startFakeClock()
  const server = invoiceViewServer()
  server.hold(INVOICE_VIEW_URL)
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    slowAfter: 1000,
    components: viewTestComponents,
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.poll(() => server.callsOf(INVOICE_VIEW_URL).length).toBe(1)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByRole('status')).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('floating slow status over server content has no axe-core violations', async () => {
  const server = invoiceViewServer()
  const { Provider } = backlitAt('/invoices/show/42', {
    fetch: server.fetch,
    slowAfter: 1000,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh activity" target={{ zones: [ACTIVITY_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  server.hold(ACTIVITY_ZONE_URL)
  startFakeClock()
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByRole('status')).toBeVisible()

  expect(await axeViolations()).toEqual([])
})
