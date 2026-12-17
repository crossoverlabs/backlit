import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { E_MISSING_DATA_PROVIDER } from '../../src/main.ts'
import {
  CUSTOMERS_VIEW_URL,
  createDataTestProvider,
  createTestServer,
  FixedViewProbe,
  INVOICE_VIEW_URL,
  createInvoiceTestServer,
  MANIFEST_RESPONSE,
  ManifestProbe,
  note,
  PAYMENTS_ZONE_URL,
  RefreshButton,
  refreshZone,
  success,
  zone,
} from '../helpers/data.tsx'

test('refresh with no target reloads every view on the page and leaves the manifest alone', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(
    <>
      <ManifestProbe />
      <FixedViewProbe
        name="invoice"
        address={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
      <FixedViewProbe name="customers" address={{ resource: 'customers', view: 'index' }} />
      <RefreshButton label="Refresh all" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()
  await expect.element(page.getByText('manifest: Acme admin', { exact: true })).toBeVisible()
  server.setResponse(INVOICE_VIEW_URL, success([note('Invoice 42 v2')]))
  server.setResponse(CUSTOMERS_VIEW_URL, success([note('Northwind v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh all' }))

  await expect.element(page.getByText('Invoice 42 v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Northwind v2', { exact: true })).toBeVisible()
  expect(server.requestsForUrl('/backlit/manifest')).toHaveLength(1)
})

test('refresh with zones reloads only the zones with those IDs', async () => {
  const totalsPath = '/backlit/zones/invoices/totals/42'
  const notesPath = '/backlit/zones/invoices/notes/42'
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([
      note('Invoice 42'),
      zone('payments', [note('Paid $0')]),
      zone('totals', [note('Total $50')]),
      zone('notes', [note('Note v1')]),
    ]),
    [PAYMENTS_ZONE_URL]: success([zone('payments', [note('Paid $100')])]),
    [totalsPath]: success([zone('totals', [note('Total $150')])]),
    [notesPath]: success([zone('notes', [note('Note v2')])]),
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(
    <>
      <FixedViewProbe
        name="invoice"
        address={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
      <RefreshButton label="Refresh selected" target={{ zones: ['payments', 'totals'] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Note v1', { exact: true })).toBeVisible()
  server.setResponse(INVOICE_VIEW_URL, success([note('Invoice 42 v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh selected' }))

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Total $150', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Note v1', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  expect(server.requestsForUrl(INVOICE_VIEW_URL)).toHaveLength(1)
  expect(server.requestsForUrl(notesPath)).toEqual([])
})

test('refresh with an empty zones list sends no requests and resolves', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(
    <>
      <FixedViewProbe
        name="invoice"
        address={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
      <RefreshButton label="Refresh none" target={{ zones: [] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh none' }))

  await expect.element(page.getByText('Refresh none status: done', { exact: true })).toBeVisible()
  expect(server.requestsForUrl(INVOICE_VIEW_URL)).toHaveLength(1)
  expect(server.requestsForUrl(PAYMENTS_ZONE_URL)).toEqual([])
})

test('refresh with a view address reloads only that view', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(
    <>
      <FixedViewProbe
        name="invoice"
        address={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
      <FixedViewProbe name="customers" address={{ resource: 'customers', view: 'index' }} />
      <RefreshButton label="Refresh customers" target={{ resource: 'customers', view: 'index' }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()
  server.setResponse(INVOICE_VIEW_URL, success([note('Invoice 42 v2')]))
  server.setResponse(CUSTOMERS_VIEW_URL, success([note('Northwind v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh customers' }))

  await expect.element(page.getByText('Northwind v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  expect(server.requestsForUrl(INVOICE_VIEW_URL)).toHaveLength(1)
})

test('refresh with a view address matches its args exactly', async () => {
  const otherInvoice = '/backlit/views/invoices/show/99'
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([note('Invoice 42')]),
    [otherInvoice]: success([note('Invoice 99')]),
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(
    <>
      <FixedViewProbe
        name="invoice-42"
        address={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
      <FixedViewProbe
        name="invoice-99"
        address={{ resource: 'invoices', view: 'show', args: ['99'] }}
      />
      <RefreshButton
        label="Refresh 42"
        target={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 99', { exact: true })).toBeVisible()
  server.setResponse(INVOICE_VIEW_URL, success([note('Invoice 42 v2')]))
  server.setResponse(otherInvoice, success([note('Invoice 99 v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh 42' }))

  await expect.element(page.getByText('Invoice 42 v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 99', { exact: true })).toBeVisible()
  expect(server.requestsForUrl(otherInvoice)).toHaveLength(1)
})

test('refresh with a view address matches its args exactly and skips views with longer args', async () => {
  const nestedView = '/backlit/views/invoices/show/42/notes'
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([note('Invoice 42')]),
    [nestedView]: success([note('Invoice 42 notes')]),
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(
    <>
      <FixedViewProbe
        name="invoice-42"
        address={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
      <FixedViewProbe
        name="invoice-42-notes"
        address={{ resource: 'invoices', view: 'show', args: ['42', 'notes'] }}
      />
      <RefreshButton
        label="Refresh 42"
        target={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 42 notes', { exact: true })).toBeVisible()
  server.setResponse(INVOICE_VIEW_URL, success([note('Invoice 42 v2')]))
  server.setResponse(nestedView, success([note('Invoice 42 notes v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh 42' }))

  await expect.element(page.getByText('Invoice 42 v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 42 notes', { exact: true })).toBeVisible()
  expect(server.requestsForUrl(nestedView)).toHaveLength(1)
})

test('refresh with args [] reloads a view mounted without args', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/customers/index', server)
  await render(
    <>
      <FixedViewProbe name="customers" address={{ resource: 'customers', view: 'index' }} />
      <RefreshButton
        label="Refresh customers"
        target={{ resource: 'customers', view: 'index', args: [] }}
      />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()
  server.setResponse(CUSTOMERS_VIEW_URL, success([note('Northwind v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh customers' }))

  await expect.element(page.getByText('Northwind v2', { exact: true })).toBeVisible()
})

test('the promise of refresh with no target resolves only after every view on the page has come', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(
    <>
      <FixedViewProbe
        name="invoice"
        address={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
      <FixedViewProbe name="customers" address={{ resource: 'customers', view: 'index' }} />
      <RefreshButton label="Refresh all" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()
  server.delayResponses(INVOICE_VIEW_URL)
  server.delayResponses(CUSTOMERS_VIEW_URL)
  server.setResponse(INVOICE_VIEW_URL, success([note('Invoice 42 v2')]))
  server.setResponse(CUSTOMERS_VIEW_URL, success([note('Northwind v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh all' }))
  await expect.poll(() => server.requestsForUrl(INVOICE_VIEW_URL).length).toBe(2)
  await expect.poll(() => server.requestsForUrl(CUSTOMERS_VIEW_URL).length).toBe(2)

  server.sendNextResponse(INVOICE_VIEW_URL)
  await expect.element(page.getByText('Invoice 42 v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Refresh all status: pending', { exact: true })).toBeVisible()

  server.sendNextResponse(CUSTOMERS_VIEW_URL)
  await expect.element(page.getByText('Refresh all status: done', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Northwind v2', { exact: true })).toBeVisible()
})

test('the promise of refresh resolves only after the reloaded view content has come', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(
    <>
      <FixedViewProbe
        name="invoice"
        address={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
      <RefreshButton
        label="Refresh invoice"
        target={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  server.delayResponses(INVOICE_VIEW_URL)
  server.setResponse(INVOICE_VIEW_URL, success([note('Invoice 42 v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh invoice' }))

  await expect.element(page.getByText('invoice state: refreshing', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('Refresh invoice status: pending', { exact: true }))
    .toBeVisible()
  await expect.element(page.getByText('Invoice 42 v2', { exact: true })).not.toBeInTheDocument()

  server.sendNextResponse(INVOICE_VIEW_URL)

  await expect
    .element(page.getByText('Refresh invoice status: done', { exact: true }))
    .toBeVisible()
  await expect.element(page.getByText('Invoice 42 v2', { exact: true })).toBeVisible()
})

test('the promise of refresh resolves only after every requested zone has come', async () => {
  const totalsPath = '/backlit/zones/invoices/totals/42'
  const server = createTestServer({
    '/backlit/manifest': MANIFEST_RESPONSE,
    [INVOICE_VIEW_URL]: success([
      note('Invoice 42'),
      zone('payments', [note('Paid $0')]),
      zone('totals', [note('Total $50')]),
    ]),
    [PAYMENTS_ZONE_URL]: success([zone('payments', [note('Paid $100')])]),
    [totalsPath]: success([zone('totals', [note('Total $150')])]),
  })
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(
    <>
      <FixedViewProbe
        name="invoice"
        address={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
      <RefreshButton label="Refresh zones" target={{ zones: ['payments', 'totals'] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Total $50', { exact: true })).toBeVisible()
  server.delayResponses(PAYMENTS_ZONE_URL)
  server.delayResponses(totalsPath)

  await userEvent.click(page.getByRole('button', { name: 'Refresh zones' }))
  await expect.poll(() => server.requestsForUrl(PAYMENTS_ZONE_URL).length).toBe(1)
  await expect.poll(() => server.requestsForUrl(totalsPath).length).toBe(1)

  server.sendNextResponse(PAYMENTS_ZONE_URL)
  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('Refresh zones status: pending', { exact: true }))
    .toBeVisible()

  server.sendNextResponse(totalsPath)
  await expect.element(page.getByText('Refresh zones status: done', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Total $150', { exact: true })).toBeVisible()
})

test('a second refresh of a view aborts the first request and shows the second response', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(
    <>
      <FixedViewProbe
        name="invoice"
        address={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
      <RefreshButton
        label="Refresh invoice"
        target={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  server.delayResponses(INVOICE_VIEW_URL)
  server.setResponse(INVOICE_VIEW_URL, success([note('Invoice v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh invoice' }))
  await expect.poll(() => server.requestsForUrl(INVOICE_VIEW_URL).length).toBe(2)
  server.setResponse(INVOICE_VIEW_URL, success([note('Invoice v3')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh invoice' }))
  await expect.poll(() => server.requestsForUrl(INVOICE_VIEW_URL).length).toBe(3)
  server.sendNextResponse(INVOICE_VIEW_URL)

  await expect.element(page.getByText('Invoice v3', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('Refresh invoice status: done', { exact: true }))
    .toBeVisible()
  expect(server.requestsForUrl(INVOICE_VIEW_URL).map((request) => request.signal?.aborted)).toEqual(
    [false, true, false]
  )
})

test('a refresh of a view by address aborts the running request of a zone inside it', async () => {
  const server = createInvoiceTestServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)
  await render(
    <>
      <FixedViewProbe
        name="invoice"
        address={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
      <RefreshButton
        label="Refresh invoice"
        target={{ resource: 'invoices', view: 'show', args: ['42'] }}
      />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  server.delayResponses(PAYMENTS_ZONE_URL)
  await refreshZone('payments')
  await expect.poll(() => server.requestsForUrl(PAYMENTS_ZONE_URL).length).toBe(1)

  await userEvent.click(page.getByRole('button', { name: 'Refresh invoice' }))

  await expect
    .poll(() => server.requestsForUrl(PAYMENTS_ZONE_URL).map((request) => request.signal?.aborted))
    .toEqual([true])
})

test('useRefresh outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = render(<RefreshButton label="Refresh" />)

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
