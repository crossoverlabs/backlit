import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { E_MISSING_DATA_PROVIDER } from '../../src/main.ts'
import {
  createDataTestProvider,
  createTestServer,
  createManifestResponse,
  NavigationProbe,
} from '../helpers/data.tsx'

test('useNavigation gives the entries of the manifest and marks the matching path active', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse([
      { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
      { label: 'Customers', to: { resource: 'customers', view: 'index' } },
    ]),
  })
  const { Provider } = createDataTestProvider('/invoices/index', server)

  await render(<NavigationProbe />, { wrapper: Provider })

  await expect.element(page.getByTestId('entries')).toHaveTextContent(
    JSON.stringify([
      { label: 'Invoices', to: '/invoices/index', active: true },
      { label: 'Customers', to: '/customers/index', active: false },
    ])
  )
})

test('at the root path, useNavigation marks only the home view entry active even when another entry shares its resource', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(
      [
        { label: 'All invoices', to: { resource: 'invoices', view: 'index' } },
        { label: 'Overdue', to: { resource: 'invoices', view: 'overdue' } },
        { label: 'Customers', to: { resource: 'customers', view: 'index' } },
      ],
      { resource: 'invoices', view: 'overdue' }
    ),
  })
  const { Provider } = createDataTestProvider('/', server)

  await render(<NavigationProbe />, { wrapper: Provider })

  await expect.element(page.getByTestId('entries')).toHaveTextContent(
    JSON.stringify([
      { label: 'All invoices', to: '/invoices/index', active: false },
      { label: 'Overdue', to: '/invoices/overdue', active: true },
      { label: 'Customers', to: '/customers/index', active: false },
    ])
  )
})

test('useNavigation marks a manifest entry active on another view of its resource', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse([
      { label: 'Credit notes', to: { resource: 'credit notes', view: 'index' } },
      { label: 'Customers', to: { resource: 'customers', view: 'index' } },
    ]),
  })
  const { Provider } = createDataTestProvider('/credit%20notes/show/42', server)

  await render(<NavigationProbe />, { wrapper: Provider })

  await expect.element(page.getByTestId('entries')).toHaveTextContent(
    JSON.stringify([
      { label: 'Credit notes', to: '/credit%20notes/index', active: true },
      { label: 'Customers', to: '/customers/index', active: false },
    ])
  )
})

test('useNavigation prefixes manifest paths with basePath and matches resource views under it', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse([
      { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
      { label: 'Customers', to: { resource: 'customers', view: 'index' } },
    ]),
  })
  const { Provider } = createDataTestProvider('/admin/invoices/show/42', server, {
    basePath: '/admin',
  })

  await render(<NavigationProbe />, { wrapper: Provider })

  await expect.element(page.getByTestId('entries')).toHaveTextContent(
    JSON.stringify([
      { label: 'Invoices', to: '/admin/invoices/index', active: true },
      { label: 'Customers', to: '/admin/customers/index', active: false },
    ])
  )
})

test('when two manifest entries share a resource, useNavigation marks only the exact view active', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse([
      { label: 'All invoices', to: { resource: 'invoices', view: 'index' } },
      { label: 'Overdue', to: { resource: 'invoices', view: 'overdue' } },
    ]),
  })
  const { Provider } = createDataTestProvider('/invoices/overdue', server)

  await render(<NavigationProbe />, { wrapper: Provider })

  await expect.element(page.getByTestId('entries')).toHaveTextContent(
    JSON.stringify([
      { label: 'All invoices', to: '/invoices/index', active: false },
      { label: 'Overdue', to: '/invoices/overdue', active: true },
    ])
  )
})

test('useNavigation passes manifest entries through transformNavigation so a custom page can be added', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse([
      { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
    ]),
  })
  const { Provider } = createDataTestProvider('/reports', server)

  await render(
    <NavigationProbe
      transformNavigation={(entries) => [...entries, { label: 'Reports', to: '/reports' }]}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByTestId('entries')).toHaveTextContent(
    JSON.stringify([
      { label: 'Invoices', to: '/invoices/index', active: false },
      { label: 'Reports', to: '/reports', active: true },
    ])
  )
})

test('a custom entry is active only on its own path, not on another path with the same first segment', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse([
      { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
    ]),
  })
  const { Provider } = createDataTestProvider('/reports/yearly', server)

  await render(
    <NavigationProbe
      transformNavigation={(entries) => [...entries, { label: 'Monthly', to: '/reports/monthly' }]}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByTestId('entries')).toHaveTextContent(
    JSON.stringify([
      { label: 'Invoices', to: '/invoices/index', active: false },
      { label: 'Monthly', to: '/reports/monthly', active: false },
    ])
  )
})

test('when a custom entry links to the root path, only that custom entry is active at "/"', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse([
      { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
    ]),
  })
  const { Provider } = createDataTestProvider('/', server)

  await render(
    <NavigationProbe
      transformNavigation={(entries) => [{ label: 'Overview', to: '/' }, ...entries]}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByTestId('entries')).toHaveTextContent(
    JSON.stringify([
      { label: 'Overview', to: '/', active: true },
      { label: 'Invoices', to: '/invoices/index', active: false },
    ])
  )
})

test('useNavigation updates the active entry when the person navigates to another page', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse([
      { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
      { label: 'Customers', to: { resource: 'customers', view: 'index' } },
    ]),
  })
  const { Provider } = createDataTestProvider('/invoices/index', server)

  await render(<NavigationProbe />, { wrapper: Provider })
  await expect
    .element(page.getByRole('link', { name: 'Invoices' }))
    .toHaveAttribute('aria-current', 'page')

  await userEvent.click(page.getByRole('link', { name: 'Customers' }))

  await expect
    .element(page.getByRole('link', { name: 'Customers' }))
    .toHaveAttribute('aria-current', 'page')
  await expect
    .element(page.getByRole('link', { name: 'Invoices' }))
    .not.toHaveAttribute('aria-current')
})

test('useNavigation gives an empty list while the manifest loads without transformNavigation', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse([
      { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
    ]),
  })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider('/invoices/index', server)

  await render(<NavigationProbe />, { wrapper: Provider })

  await expect.element(page.getByTestId('entries')).toHaveTextContent('[]')
})

test('useNavigation passes an empty list to transformNavigation while the manifest loads', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse([
      { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
    ]),
  })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider('/reports', server)

  await render(
    <NavigationProbe
      transformNavigation={(entries) => [...entries, { label: 'Reports', to: '/reports' }]}
    />,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByTestId('entries'))
    .toHaveTextContent(JSON.stringify([{ label: 'Reports', to: '/reports', active: true }]))
})

test('useNavigation marks no entry active on an unmatched non-view path', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse([
      { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
    ]),
  })
  const { Provider } = createDataTestProvider('/settings', server)

  await render(
    <NavigationProbe
      transformNavigation={(entries) => [...entries, { label: 'Reports', to: '/reports' }]}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByTestId('entries')).toHaveTextContent(
    JSON.stringify([
      { label: 'Invoices', to: '/invoices/index', active: false },
      { label: 'Reports', to: '/reports', active: false },
    ])
  )
})

test('useNavigation outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = render(<NavigationProbe />)

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
