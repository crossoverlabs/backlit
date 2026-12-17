import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { BacklitView, Slot } from '../src/main.ts'
import { axeViolations } from './helpers/axe.ts'
import {
  createBacklitTestProvider,
  createTestServer,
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
  createInvoiceViewTestServer,
  invoiceZone,
  navLinkBlock,
  NOTES_ZONE_ID,
  NOTES_ZONE_URL,
  PAYMENTS_ZONE_ID,
  PAYMENTS_ZONE_URL,
  stateProbeBlock,
  viewTestComponents,
} from './helpers/view_blocks.tsx'

test('BacklitView renders the blocks and nested zones of the current location', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Paid $0' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
})

test('BacklitView renders no page title heading of its own', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()

  await expect.element(page.getByRole('heading', { level: 1 })).not.toBeInTheDocument()
})

test('BacklitView renders the manifest home view at "/"', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
})

test('BacklitView shows an empty content area with data-state="loading" and no skeleton during first load', async () => {
  const server = createInvoiceViewTestServer()
  server.delayResponses(INVOICE_VIEW_URL)
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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

test('BacklitView sets data-state="ready" and omits aria-busy once loaded', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()

  const view = page.elementLocator(elementBySlot('view'))
  await expect.element(view).toHaveAttribute('data-state', 'ready')
  await expect.element(view).not.toHaveAttribute('aria-busy')
})

test('BacklitView sets data-state="refreshing" and aria-busy="true" while refreshing', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.delayResponses(INVOICE_VIEW_URL)

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  const view = page.elementLocator(elementBySlot('view'))
  await expect.element(view).toHaveAttribute('data-state', 'refreshing')
  await expect.element(view).toHaveAttribute('aria-busy', 'true')
})

test('BacklitView keeps the old content visible while refreshing', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.delayResponses(INVOICE_VIEW_URL)

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect
    .element(page.elementLocator(elementBySlot('view')))
    .toHaveAttribute('data-state', 'refreshing')
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
})

test('a refreshing zone sets its own data-state="refreshing" and aria-busy="true" while the view stays ready', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.delayResponses(PAYMENTS_ZONE_URL)

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  const paymentsZone = page.elementLocator(elementByZoneId(PAYMENTS_ZONE_ID))
  await expect.element(paymentsZone).toHaveAttribute('data-state', 'refreshing')
  await expect.element(paymentsZone).toHaveAttribute('aria-busy', 'true')
  await expect
    .element(page.elementLocator(elementBySlot('view')))
    .toHaveAttribute('data-state', 'ready')
})

test('a refreshing zone keeps its old content visible while reloading', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.delayResponses(PAYMENTS_ZONE_URL)

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect
    .element(page.elementLocator(elementByZoneId(PAYMENTS_ZONE_ID)))
    .toHaveAttribute('data-state', 'refreshing')
  await expect.element(page.getByRole('heading', { name: 'Paid $0' })).toBeVisible()
})

test('a nested zone keeps its own data-state="ready" and omits aria-busy while its parent zone is refreshing', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.delayResponses(PAYMENTS_ZONE_URL)

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect
    .element(page.elementLocator(elementByZoneId(PAYMENTS_ZONE_ID)))
    .toHaveAttribute('data-state', 'refreshing')
  const activityZone = page.elementLocator(elementByZoneId(ACTIVITY_ZONE_ID))
  await expect.element(activityZone).toHaveAttribute('data-state', 'ready')
  await expect.element(activityZone).not.toHaveAttribute('aria-busy')
})

test('first-load 404 shows "Page not found", default description, code 404, and "Go to home" link', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/999', {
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
  await expect.element(alert.getByRole('link', { name: 'Go to home' })).toBeVisible()
})

test('clicking "Go to home" on a first-load 404 opens the home view of the manifest', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/999', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Go to home' }))

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
})

test.each([{ basePath: '/admin' }, { basePath: '/admin/' }])(
  'first-load 404 under basePath "$basePath" opens the home view when clicking "Go to home"',
  async ({ basePath }) => {
    const server = createInvoiceViewTestServer()
    const { Provider } = createBacklitTestProvider('/admin/invoices/show/999', {
      fetch: server.fetch,
      basePath,
      components: viewTestComponents,
    })

    await render(<BacklitView />, { wrapper: Provider })
    await expect.element(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()

    await userEvent.click(page.getByRole('link', { name: 'Go to home' }))

    await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
  }
)

test.each([
  { basePath: undefined, path: '/invoices/show/999', expectedHref: '/' },
  { basePath: '/admin', path: '/admin/invoices/show/999', expectedHref: '/admin' },
])(
  'first-load 404 falls back to "$expectedHref" when the manifest has not loaded yet',
  async ({ basePath, path, expectedHref }) => {
    const server = createInvoiceViewTestServer()
    server.delayResponses('/backlit/manifest')
    const { Provider } = createBacklitTestProvider(path, {
      fetch: server.fetch,
      ...(basePath !== undefined && { basePath }),
      components: viewTestComponents,
    })

    await render(<BacklitView />, { wrapper: Provider })

    await expect
      .element(page.getByRole('link', { name: 'Go to home' }))
      .toHaveAttribute('href', expectedHref)
  }
)

test('first-load 404 uses the server message in place of the default description', async () => {
  const server = createInvoiceViewTestServer()
  server.setErrorResponse('/backlit/views/invoices/show/999', 404, 'Invoice 999 does not exist.')
  const { Provider } = createBacklitTestProvider('/invoices/show/999', {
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

test('first-load 404 falls back to the default description when the server message is empty', async () => {
  const server = createInvoiceViewTestServer()
  server.setErrorResponse('/backlit/views/invoices/show/999', 404, '')
  const { Provider } = createBacklitTestProvider('/invoices/show/999', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })

  await expect
    .element(page.getByText('The page you asked for does not exist or has moved.', { exact: true }))
    .toBeVisible()
})

test('first-load network failure shows "Cannot reach the server", "No response", and "Try again"', async () => {
  const server = createInvoiceViewTestServer()
  server.simulateNetworkError(INVOICE_VIEW_URL)
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  await expect.element(alert.getByRole('button', { name: 'Try again' })).toBeVisible()
})

test('clicking "Try again" on a first-load network failure reloads the view', async () => {
  const server = createInvoiceViewTestServer()
  server.simulateNetworkError(INVOICE_VIEW_URL)
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Cannot reach the server' })).toBeVisible()

  server.setResponse(INVOICE_VIEW_URL, success([noteBlock('Invoice 42 restored')]))
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Invoice 42 restored' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
})

test('first-load 500 shows "This page did not load", default description, code 500, and "Try again"', async () => {
  const server = createInvoiceViewTestServer()
  server.setErrorResponse(INVOICE_VIEW_URL, 500)
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  await expect.element(alert.getByRole('button', { name: 'Try again' })).toBeVisible()
})

test('clicking "Try again" on a first-load 500 error reloads the view', async () => {
  const server = createInvoiceViewTestServer()
  server.setErrorResponse(INVOICE_VIEW_URL, 500)
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'This page did not load' })).toBeVisible()

  server.setResponse(INVOICE_VIEW_URL, success([noteBlock('Invoice 42 loaded')]))
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Invoice 42 loaded' })).toBeVisible()
})

test('first-load 403 uses the server message in place of the default description', async () => {
  const server = createInvoiceViewTestServer()
  server.setErrorResponse(INVOICE_VIEW_URL, 403, 'You cannot view this invoice.')
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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

test('first-load 500 falls back to the default description when the server message is empty', async () => {
  const server = createInvoiceViewTestServer()
  server.setErrorResponse(INVOICE_VIEW_URL, 500, '')
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<BacklitView />, { wrapper: Provider })

  await expect
    .element(page.getByText('The server returned an unexpected error.', { exact: true }))
    .toBeVisible()
})

test('navigating from a loaded view to a 404 view shows the full-area "Page not found" error', async () => {
  const server = createTestServer({
    [HOME_VIEW_URL]: success([
      noteBlock('All invoices'),
      navLinkBlock('Missing invoice', '/invoices/show/999'),
    ]),
  })
  const { Provider } = createBacklitTestProvider('/invoices/index', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Missing invoice' }))

  await expect.element(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'All invoices' })).not.toBeInTheDocument()
})

test('a failed view refresh keeps old content, sets data-state="error", and shows one alert with no HTTP status', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.setErrorResponse(INVOICE_VIEW_URL, 502)

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect.element(alert.getByText('This page did not refresh.', { exact: true })).toBeVisible()
  await expect
    .element(alert.getByText('It shows the data from before.', { exact: true }))
    .toBeVisible()
  await expect.element(alert.getByText('502')).not.toBeInTheDocument()
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  await expect
    .element(page.elementLocator(elementBySlot('view')))
    .toHaveAttribute('data-state', 'error')
})

test('clicking "Try again" on a failed view refresh alert reloads the view and clears the alert', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.setErrorResponse(INVOICE_VIEW_URL, 502)
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  await expect.element(page.getByRole('alert')).toBeVisible()

  server.setResponse(INVOICE_VIEW_URL, success([noteBlock('Invoice 42 refreshed')]))
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Invoice 42 refreshed' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
})

test('a failed nested zone keeps its old content and data-state="error" and shows one singular alert with no HTTP status', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.setErrorResponse(ACTIVITY_ZONE_URL, 500)

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect
    .element(alert.getByText('Part of this page did not refresh.', { exact: true }))
    .toBeVisible()
  await expect
    .element(alert.getByText('It shows the data from before.', { exact: true }))
    .toBeVisible()
  await expect.element(alert.getByText('500')).not.toBeInTheDocument()
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await expect
    .element(page.elementLocator(elementByZoneId(ACTIVITY_ZONE_ID)))
    .toHaveAttribute('data-state', 'error')
})

test('clicking "Try again" on a single failed zone alert reloads only that zone', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.setErrorResponse(ACTIVITY_ZONE_URL, 500)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect.element(page.getByRole('alert')).toBeVisible()

  server.setResponse(
    ACTIVITY_ZONE_URL,
    success([invoiceZone('activity', [noteBlock('Activity recovered')])])
  )
  const requestCountBeforeRetry = server.requestedUrls.length
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Activity recovered' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  expect(server.requestedUrls.slice(requestCountBeforeRetry)).toEqual([ACTIVITY_ZONE_URL])
})

test('two failed zones show one alert with their count and keep data-state="error"', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.setErrorResponse(ACTIVITY_ZONE_URL, 500)
  server.setErrorResponse(NOTES_ZONE_URL, 503)

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect
    .element(alert.getByText('2 parts of this page did not refresh.', { exact: true }))
    .toBeVisible()
  await expect
    .element(alert.getByText('It shows the data from before.', { exact: true }))
    .toBeVisible()
  await expect
    .element(page.elementLocator(elementByZoneId(ACTIVITY_ZONE_ID)))
    .toHaveAttribute('data-state', 'error')
  await expect
    .element(page.elementLocator(elementByZoneId(NOTES_ZONE_ID)))
    .toHaveAttribute('data-state', 'error')
})

test('clicking "Try again" with two failed zones reloads only those two failed zones', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.setErrorResponse(ACTIVITY_ZONE_URL, 500)
  server.setErrorResponse(NOTES_ZONE_URL, 503)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('2 parts of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  server.setResponse(
    ACTIVITY_ZONE_URL,
    success([invoiceZone('activity', [noteBlock('Activity v2')])])
  )
  server.setResponse(NOTES_ZONE_URL, success([invoiceZone('notes', [noteBlock('Notes v2')])]))
  const requestCountBeforeRetry = server.requestedUrls.length
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Activity v2' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Notes v2' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  expect(server.requestedUrls.slice(requestCountBeforeRetry).toSorted()).toEqual(
    [ACTIVITY_ZONE_URL, NOTES_ZONE_URL].toSorted()
  )
})

test('a failed view refresh replaces a failed zone alert with "This page did not refresh."', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh notes" target={{ zones: [NOTES_ZONE_ID] }} />
      <RefreshButton label="Refresh view" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Notes v1' })).toBeVisible()
  server.setErrorResponse(NOTES_ZONE_URL, 500)
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('Part of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  server.setErrorResponse(INVOICE_VIEW_URL, 500)
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect.element(alert.getByText('This page did not refresh.', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('Part of this page did not refresh.', { exact: true }))
    .not.toBeInTheDocument()
})

test('clicking "Try again" when both a zone and the view failed reloads only the view', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh notes" target={{ zones: [NOTES_ZONE_ID] }} />
      <RefreshButton label="Refresh view" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Notes v1' })).toBeVisible()
  server.setErrorResponse(NOTES_ZONE_URL, 500)
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('Part of this page did not refresh.', { exact: true })
    )
    .toBeVisible()
  server.setErrorResponse(INVOICE_VIEW_URL, 500)
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect.element(alert.getByText('This page did not refresh.', { exact: true })).toBeVisible()

  server.setResponse(INVOICE_VIEW_URL, success([noteBlock('Invoice 42 restored')]))
  const requestCountBeforeRetry = server.requestedUrls.length
  await userEvent.click(alert.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Invoice 42 restored' })).toBeVisible()
  expect(server.requestedUrls.slice(requestCountBeforeRetry)).toEqual([INVOICE_VIEW_URL])
})

test('blocks and zones keep their DOM nodes and unsaved text when the alert appears', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  const activityNodeBefore = elementByZoneId(ACTIVITY_ZONE_ID)
  const notesNodeBefore = elementByZoneId(NOTES_ZONE_ID)

  server.setErrorResponse(ACTIVITY_ZONE_URL, 500)
  server.setErrorResponse(NOTES_ZONE_URL, 500)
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
})

test('blocks and zones keep their DOM nodes, unsaved text, and focus when the alert disappears', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  const activityNodeBefore = elementByZoneId(ACTIVITY_ZONE_ID)
  const notesNodeBefore = elementByZoneId(NOTES_ZONE_ID)

  server.setErrorResponse(ACTIVITY_ZONE_URL, 500)
  server.setErrorResponse(NOTES_ZONE_URL, 500)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('2 parts of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  server.setResponse(
    ACTIVITY_ZONE_URL,
    success([invoiceZone('activity', [noteBlock('Activity v2')])])
  )
  server.setResponse(NOTES_ZONE_URL, success([invoiceZone('notes', [noteBlock('Notes v2')])]))
  server.delayResponses(ACTIVITY_ZONE_URL)
  server.delayResponses(NOTES_ZONE_URL)
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))
  await userEvent.click(customer)
  await expect.element(customer).toHaveFocus()

  server.resumeResponses(ACTIVITY_ZONE_URL)
  server.resumeResponses(NOTES_ZONE_URL)
  await expect.element(page.getByRole('heading', { name: 'Activity v2' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()

  expect(customer.element()).toBe(inputElementBefore)
  expect(elementByZoneId(ACTIVITY_ZONE_ID)).toBe(activityNodeBefore)
  expect(elementByZoneId(NOTES_ZONE_ID)).toBe(notesNodeBefore)
  await expect.element(customer).toHaveValue('Typed, not saved')
  await expect.element(customer).toHaveFocus()
})

test('BacklitView does not remount blocks when the view content refreshes', async () => {
  const server = createTestServer({
    [INVOICE_VIEW_URL]: success([noteBlock('Version 1'), editorBlock('Customer', 'Northwind')]),
  })
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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

  server.setResponse(
    INVOICE_VIEW_URL,
    success([noteBlock('Version 2'), editorBlock('Customer', 'Server value')])
  )
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByRole('heading', { name: 'Version 2' })).toBeVisible()
  expect(customer.element()).toBe(inputNodeBefore)
  await expect.element(customer).toHaveValue('Unsaved draft')
})

test('the initial load shows "This page is taking longer than usual" with role="status" at the configured threshold', async () => {
  startFakeClock()
  const server = createInvoiceViewTestServer()
  server.delayResponses(INVOICE_VIEW_URL)
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
    components: viewTestComponents,
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.poll(() => server.requestsForUrl(INVOICE_VIEW_URL).length).toBe(1)
  const startedAtMilliseconds =
    server.requestsForUrl(INVOICE_VIEW_URL).at(-1)?.startedAtMilliseconds ?? 0

  await moveClock(startedAtMilliseconds + 1000 - Date.now() - 1)
  await expect.element(page.getByRole('status')).not.toBeInTheDocument()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  const status = page.getByRole('status')
  await expect.element(status).toBeVisible()
  await expect.element(status).toHaveTextContent('This page is taking longer than usual')
})

test('a slow view refresh shows "This page is taking longer than usual" over the kept content', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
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
  server.delayResponses(INVOICE_VIEW_URL)
  startFakeClock()

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  await vi.advanceTimersByTimeAsync(0)
  const startedAtMilliseconds =
    server.requestsForUrl(INVOICE_VIEW_URL).at(-1)?.startedAtMilliseconds ?? 0

  await moveClock(startedAtMilliseconds + 1000 - Date.now() - 1)
  await expect.element(page.getByRole('status')).not.toBeInTheDocument()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  const status = page.getByRole('status')
  await expect.element(status).toBeVisible()
  await expect.element(status).toHaveTextContent('This page is taking longer than usual')
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
})

test('a slow nested zone refresh shows "Part of this page is taking longer than usual" with role="status"', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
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
  server.delayResponses(ACTIVITY_ZONE_URL)
  startFakeClock()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  const startedAtMilliseconds =
    server.requestsForUrl(ACTIVITY_ZONE_URL).at(-1)?.startedAtMilliseconds ?? 0

  await moveClock(startedAtMilliseconds + 1000 - Date.now() - 1)
  await expect.element(page.getByRole('status')).not.toBeInTheDocument()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  const status = page.getByRole('status')
  await expect.element(status).toBeVisible()
  await expect.element(status).toHaveTextContent('Part of this page is taking longer than usual')
})

test('a slow view status takes precedence over a slow zone status', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh view" />
      <RefreshButton label="Refresh activity" target={{ zones: [ACTIVITY_ZONE_ID] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  server.delayResponses(INVOICE_VIEW_URL)
  server.delayResponses(ACTIVITY_ZONE_URL)
  startFakeClock()

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  await vi.advanceTimersByTimeAsync(0)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  await moveClock(1000)
  vi.useRealTimers()

  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent('This page is taking longer than usual')
})

test('a zone refresh alert wins over a slow zone status', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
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
  server.setErrorResponse(NOTES_ZONE_URL, 500)
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('Part of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  server.delayResponses(ACTIVITY_ZONE_URL)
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

test('a zone refresh alert wins over a slow view refresh status', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
    components: viewTestComponents,
  })
  await render(
    <>
      <BacklitView />
      <RefreshButton label="Refresh notes" target={{ zones: [NOTES_ZONE_ID] }} />
      <RefreshButton label="Refresh view" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Notes v1' })).toBeVisible()
  server.setErrorResponse(NOTES_ZONE_URL, 500)
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('Part of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  server.delayResponses(INVOICE_VIEW_URL)
  startFakeClock()
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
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
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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

  server.delayResponses(INVOICE_VIEW_URL)
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('page view: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('page zone: none', { exact: true })).toBeVisible()
})

test('useZoneState gives "refreshing" to a nested zone when its parent zone is refreshing', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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

  server.delayResponses(PAYMENTS_ZONE_URL)
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('payments zone: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('notes zone: ready', { exact: true })).toBeVisible()
})

test('useZoneState gives "refreshing" to zones when the parent view is refreshing', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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

  server.delayResponses(INVOICE_VIEW_URL)
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('payments zone: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: refreshing', { exact: true })).toBeVisible()
})

test('useZoneState gives "refreshing" only to the nested zone when only the nested zone refreshes', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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

  server.delayResponses(ACTIVITY_ZONE_URL)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  await expect.element(page.getByText('payments zone: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: refreshing', { exact: true })).toBeVisible()
})

test('useZoneState gives "error" only to the failed zone while its parent stays "ready"', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.setErrorResponse(ACTIVITY_ZONE_URL, 500)

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  await expect.element(page.getByText('payments zone: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: error', { exact: true })).toBeVisible()
})

test('useZoneState does not propagate "error" from a failed parent zone to a healthy nested zone', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()
  server.setErrorResponse(PAYMENTS_ZONE_URL, 500)

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('payments zone: error', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()
})

test('useZoneState does not propagate "error" from a failed view refresh to healthy zones', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.setErrorResponse(INVOICE_VIEW_URL, 500)

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('page view: error', { exact: true })).toBeVisible()
  await expect.element(page.getByText('payments zone: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()
})

test('useViewState defaults to "ready" and useZoneState defaults to null outside BacklitView', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/', {
    fetch: server.fetch,
    components: viewTestComponents,
  })

  await render(<Slot nodes={[stateProbeBlock('standalone')]} />, { wrapper: Provider })

  await expect.element(page.getByText('standalone view: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('standalone zone: none', { exact: true })).toBeVisible()
})

test('ready BacklitView has no axe-core violations', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
    setup: (server: ReturnType<typeof createInvoiceViewTestServer>) =>
      server.setErrorResponse(INVOICE_VIEW_URL, 404),
  },
  {
    label: '500',
    setup: (server: ReturnType<typeof createInvoiceViewTestServer>) =>
      server.setErrorResponse(INVOICE_VIEW_URL, 500),
  },
  {
    label: 'offline',
    setup: (server: ReturnType<typeof createInvoiceViewTestServer>) =>
      server.simulateNetworkError(INVOICE_VIEW_URL),
  },
])('first-load $label error state has no axe-core violations', async ({ setup }) => {
  const server = createInvoiceViewTestServer()
  setup(server)
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    components: viewTestComponents,
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('alert')).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('floating refresh alert over server content has no axe-core violations', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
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
  server.setErrorResponse(ACTIVITY_ZONE_URL, 500)
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect.element(page.getByRole('alert')).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('first-load slow status has no axe-core violations', async () => {
  startFakeClock()
  const server = createInvoiceViewTestServer()
  server.delayResponses(INVOICE_VIEW_URL)
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
    components: viewTestComponents,
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.poll(() => server.requestsForUrl(INVOICE_VIEW_URL).length).toBe(1)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByRole('status')).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('floating slow status over server content has no axe-core violations', async () => {
  const server = createInvoiceViewTestServer()
  const { Provider } = createBacklitTestProvider('/invoices/show/42', {
    fetch: server.fetch,
    slowAfterMilliseconds: 1000,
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
  server.delayResponses(ACTIVITY_ZONE_URL)
  startFakeClock()
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await vi.advanceTimersByTimeAsync(0)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await expect.element(page.getByRole('status')).toBeVisible()

  expect(await axeViolations()).toEqual([])
})
