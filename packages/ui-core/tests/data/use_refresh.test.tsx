import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render, renderHook } from 'vitest-browser-react'

import { E_MISSING_DATA_PROVIDER, useManifest, useRefresh } from '../../src/main.ts'
import { FixedViewProbe, RefreshButton } from '../helpers/data_probes.tsx'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import {
  createManifestResponse,
  createTestServer,
  noteBlock,
  successResponse,
  zoneNode,
} from '../helpers/test_server.ts'

test('refresh with no target reloads every view on the page and leaves the manifest alone', async () => {
  function ManifestTitle() {
    const { manifest } = useManifest()
    return <p>manifest: {manifest === null ? 'none' : manifest.title}</p>
  }

  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({ title: 'Acme admin' }),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(
    <>
      <ManifestTitle />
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
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )
  server.setResponse('/backlit/views/customers/index', successResponse([noteBlock('Northwind v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh all' }))

  await expect.element(page.getByText('Invoice 42 v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Northwind v2', { exact: true })).toBeVisible()
  expect(server.requestsForUrl('/backlit/manifest')).toHaveLength(1)
})

test('refresh with zones reloads only the zones with those IDs', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      noteBlock('Invoice 42'),
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
      zoneNode({
        id: 'totals',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Total $50')],
      }),
      zoneNode({
        id: 'notes',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Note v1')],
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
    '/backlit/zones/invoices/totals/42': successResponse([
      zoneNode({
        id: 'totals',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Total $150')],
      }),
    ]),
    '/backlit/zones/invoices/notes/42': successResponse([
      zoneNode({
        id: 'notes',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Note v2')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )

  await userEvent.click(page.getByRole('button', { name: 'Refresh selected' }))

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Total $150', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Note v1', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  expect(server.requestsForUrl('/backlit/views/invoices/show/42')).toHaveLength(1)
  expect(server.requestsForUrl('/backlit/zones/invoices/notes/42')).toEqual([])
})

test('refresh with an empty zones list sends no requests and resolves', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      noteBlock('Invoice 42'),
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
  expect(server.requestsForUrl('/backlit/views/invoices/show/42')).toHaveLength(1)
  expect(server.requestsForUrl('/backlit/zones/invoices/payments/42')).toEqual([])
})

test('refresh with a view address reloads only that view', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )
  server.setResponse('/backlit/views/customers/index', successResponse([noteBlock('Northwind v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh customers' }))

  await expect.element(page.getByText('Northwind v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  expect(server.requestsForUrl('/backlit/views/invoices/show/42')).toHaveLength(1)
})

test('refresh with a view address matches its args exactly', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/invoices/show/99': successResponse([noteBlock('Invoice 99')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )
  server.setResponse(
    '/backlit/views/invoices/show/99',
    successResponse([noteBlock('Invoice 99 v2')])
  )

  await userEvent.click(page.getByRole('button', { name: 'Refresh 42' }))

  await expect.element(page.getByText('Invoice 42 v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 99', { exact: true })).toBeVisible()
  expect(server.requestsForUrl('/backlit/views/invoices/show/99')).toHaveLength(1)
})

test('refresh with a view address matches its args exactly and skips views with longer args', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/invoices/show/42/notes': successResponse([noteBlock('Invoice 42 notes')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )
  server.setResponse(
    '/backlit/views/invoices/show/42/notes',
    successResponse([noteBlock('Invoice 42 notes v2')])
  )

  await userEvent.click(page.getByRole('button', { name: 'Refresh 42' }))

  await expect.element(page.getByText('Invoice 42 v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Invoice 42 notes', { exact: true })).toBeVisible()
  expect(server.requestsForUrl('/backlit/views/invoices/show/42/notes')).toHaveLength(1)
})

test('refresh with args [] reloads a view mounted without args', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/customers/index',
    fetch: server.fetch,
  })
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
  server.setResponse('/backlit/views/customers/index', successResponse([noteBlock('Northwind v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh customers' }))

  await expect.element(page.getByText('Northwind v2', { exact: true })).toBeVisible()
})

test('the promise of refresh with no target resolves only after every view on the page has come', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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
  server.delayResponses('/backlit/views/invoices/show/42')
  server.delayResponses('/backlit/views/customers/index')
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )
  server.setResponse('/backlit/views/customers/index', successResponse([noteBlock('Northwind v2')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh all' }))
  await expect.poll(() => server.requestsForUrl('/backlit/views/invoices/show/42').length).toBe(2)
  await expect.poll(() => server.requestsForUrl('/backlit/views/customers/index').length).toBe(2)

  server.sendNextResponse('/backlit/views/invoices/show/42')
  await expect.element(page.getByText('Invoice 42 v2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Refresh all status: pending', { exact: true })).toBeVisible()

  server.sendNextResponse('/backlit/views/customers/index')
  await expect.element(page.getByText('Refresh all status: done', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Northwind v2', { exact: true })).toBeVisible()
})

test('the promise of refresh resolves only after the reloaded view content has come', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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
  server.delayResponses('/backlit/views/invoices/show/42')
  server.setResponse(
    '/backlit/views/invoices/show/42',
    successResponse([noteBlock('Invoice 42 v2')])
  )

  await userEvent.click(page.getByRole('button', { name: 'Refresh invoice' }))

  await expect.element(page.getByText('invoice state: refreshing', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('Refresh invoice status: pending', { exact: true }))
    .toBeVisible()
  await expect.element(page.getByText('Invoice 42 v2', { exact: true })).not.toBeInTheDocument()

  server.sendNextResponse('/backlit/views/invoices/show/42')

  await expect
    .element(page.getByText('Refresh invoice status: done', { exact: true }))
    .toBeVisible()
  await expect.element(page.getByText('Invoice 42 v2', { exact: true })).toBeVisible()
})

test('the promise of refresh resolves only after every requested zone has come', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      noteBlock('Invoice 42'),
      zoneNode({
        id: 'payments',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Paid $0')],
      }),
      zoneNode({
        id: 'totals',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Total $50')],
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
    '/backlit/zones/invoices/totals/42': successResponse([
      zoneNode({
        id: 'totals',
        resource: 'invoices',
        args: ['42'],
        content: [noteBlock('Total $150')],
      }),
    ]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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
  server.delayResponses('/backlit/zones/invoices/payments/42')
  server.delayResponses('/backlit/zones/invoices/totals/42')

  await userEvent.click(page.getByRole('button', { name: 'Refresh zones' }))
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)
  await expect.poll(() => server.requestsForUrl('/backlit/zones/invoices/totals/42').length).toBe(1)

  server.sendNextResponse('/backlit/zones/invoices/payments/42')
  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('Refresh zones status: pending', { exact: true }))
    .toBeVisible()

  server.sendNextResponse('/backlit/zones/invoices/totals/42')
  await expect.element(page.getByText('Refresh zones status: done', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Total $150', { exact: true })).toBeVisible()
})

test('a second refresh of a view aborts the first request', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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
  server.delayResponses('/backlit/views/invoices/show/42')
  await userEvent.click(page.getByRole('button', { name: 'Refresh invoice' }))
  await expect.poll(() => server.requestsForUrl('/backlit/views/invoices/show/42').length).toBe(2)

  await userEvent.click(page.getByRole('button', { name: 'Refresh invoice' }))
  await expect.poll(() => server.requestsForUrl('/backlit/views/invoices/show/42').length).toBe(3)

  expect(
    server
      .requestsForUrl('/backlit/views/invoices/show/42')
      .map((request) => request.signal?.aborted)
  ).toEqual([false, true, false])
})

test('a second refresh of a view shows the second response', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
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
  server.delayResponses('/backlit/views/invoices/show/42')
  server.setResponse('/backlit/views/invoices/show/42', successResponse([noteBlock('Invoice v2')]))
  await userEvent.click(page.getByRole('button', { name: 'Refresh invoice' }))
  await expect.poll(() => server.requestsForUrl('/backlit/views/invoices/show/42').length).toBe(2)
  server.setResponse('/backlit/views/invoices/show/42', successResponse([noteBlock('Invoice v3')]))

  await userEvent.click(page.getByRole('button', { name: 'Refresh invoice' }))
  await expect.poll(() => server.requestsForUrl('/backlit/views/invoices/show/42').length).toBe(3)
  server.sendNextResponse('/backlit/views/invoices/show/42')

  await expect.element(page.getByText('Invoice v3', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('Refresh invoice status: done', { exact: true }))
    .toBeVisible()
})

test('a refresh of a view by address aborts the running request of a zone inside it', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
      noteBlock('Invoice 42'),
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
  })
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
  server.delayResponses('/backlit/zones/invoices/payments/42')
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect
    .poll(() => server.requestsForUrl('/backlit/zones/invoices/payments/42').length)
    .toBe(1)

  await userEvent.click(page.getByRole('button', { name: 'Refresh invoice' }))

  await expect
    .poll(() =>
      server
        .requestsForUrl('/backlit/zones/invoices/payments/42')
        .map((request) => request.signal?.aborted)
    )
    .toEqual([true])
})

test('useRefresh outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useRefresh())

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
