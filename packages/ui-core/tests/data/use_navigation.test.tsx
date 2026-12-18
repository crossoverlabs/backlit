import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render, renderHook } from 'vitest-browser-react'

import { E_MISSING_DATA_PROVIDER, useNavigation, useRouter } from '../../src/main.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { createManifestResponse, createTestServer } from '../helpers/test_server.ts'

test('useNavigation gives the entries of the manifest and marks the matching path active', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({
      navigation: [
        { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
        { label: 'Customers', to: { resource: 'customers', view: 'index' } },
      ],
    }),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/index',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useNavigation(), { wrapper: Provider })

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'Invoices', to: '/invoices/index', active: true },
      { label: 'Customers', to: '/customers/index', active: false },
    ])
})

test('at the root path, useNavigation marks only the home view entry active even when another entry shares its resource', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({
      home: { resource: 'invoices', view: 'overdue' },
      navigation: [
        { label: 'All invoices', to: { resource: 'invoices', view: 'index' } },
        { label: 'Overdue', to: { resource: 'invoices', view: 'overdue' } },
        { label: 'Customers', to: { resource: 'customers', view: 'index' } },
      ],
    }),
  })
  const { Provider } = createDataTestProvider({ initialPath: '/', fetch: server.fetch })

  const { result } = await renderHook(() => useNavigation(), { wrapper: Provider })

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'All invoices', to: '/invoices/index', active: false },
      { label: 'Overdue', to: '/invoices/overdue', active: true },
      { label: 'Customers', to: '/customers/index', active: false },
    ])
})

test('useNavigation marks a manifest entry active on another view of its resource', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({
      navigation: [
        { label: 'Credit notes', to: { resource: 'credit notes', view: 'index' } },
        { label: 'Customers', to: { resource: 'customers', view: 'index' } },
      ],
    }),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/credit%20notes/show/42',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useNavigation(), { wrapper: Provider })

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'Credit notes', to: '/credit%20notes/index', active: true },
      { label: 'Customers', to: '/customers/index', active: false },
    ])
})

test('useNavigation prefixes manifest paths with basePath and matches resource views under it', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({
      navigation: [
        { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
        { label: 'Customers', to: { resource: 'customers', view: 'index' } },
      ],
    }),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/admin/invoices/show/42',
    fetch: server.fetch,
    basePath: '/admin',
  })

  const { result } = await renderHook(() => useNavigation(), { wrapper: Provider })

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'Invoices', to: '/admin/invoices/index', active: true },
      { label: 'Customers', to: '/admin/customers/index', active: false },
    ])
})

test('when two manifest entries share a resource, useNavigation marks only the exact view active', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({
      navigation: [
        { label: 'All invoices', to: { resource: 'invoices', view: 'index' } },
        { label: 'Overdue', to: { resource: 'invoices', view: 'overdue' } },
      ],
    }),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/overdue',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useNavigation(), { wrapper: Provider })

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'All invoices', to: '/invoices/index', active: false },
      { label: 'Overdue', to: '/invoices/overdue', active: true },
    ])
})

test('useNavigation passes manifest entries through transformNavigation so a custom page can be added', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({
      navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
    }),
  })
  const { Provider } = createDataTestProvider({ initialPath: '/reports', fetch: server.fetch })

  const { result } = await renderHook(
    () => useNavigation((entries) => [...entries, { label: 'Reports', to: '/reports' }]),
    { wrapper: Provider }
  )

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'Invoices', to: '/invoices/index', active: false },
      { label: 'Reports', to: '/reports', active: true },
    ])
})

test('a custom entry is active only on its own path, not on another path with the same first segment', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({
      navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
    }),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/reports/yearly',
    fetch: server.fetch,
  })

  const { result } = await renderHook(
    () => useNavigation((entries) => [...entries, { label: 'Monthly', to: '/reports/monthly' }]),
    { wrapper: Provider }
  )

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'Invoices', to: '/invoices/index', active: false },
      { label: 'Monthly', to: '/reports/monthly', active: false },
    ])
})

test('when a custom entry links to the root path, only that custom entry is active at "/"', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({
      home: { resource: 'invoices', view: 'index' },
      navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
    }),
  })
  const { Provider } = createDataTestProvider({ initialPath: '/', fetch: server.fetch })

  const { result } = await renderHook(
    () => useNavigation((entries) => [{ label: 'Overview', to: '/' }, ...entries]),
    { wrapper: Provider }
  )

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'Overview', to: '/', active: true },
      { label: 'Invoices', to: '/invoices/index', active: false },
    ])
})

test('useNavigation updates the active entry when the person navigates to another page', async () => {
  function Navigation() {
    const entries = useNavigation()
    const { Link } = useRouter()
    return (
      <nav aria-label="Main">
        {entries.map((entry) => (
          <Link
            key={entry.to}
            to={entry.to}
            {...(entry.active ? { 'aria-current': 'page' as const } : {})}
          >
            {entry.label}
          </Link>
        ))}
      </nav>
    )
  }

  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({
      navigation: [
        { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
        { label: 'Customers', to: { resource: 'customers', view: 'index' } },
      ],
    }),
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/index',
    fetch: server.fetch,
  })

  await render(<Navigation />, { wrapper: Provider })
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
    '/backlit/manifest': createManifestResponse({
      navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
    }),
  })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/index',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useNavigation(), { wrapper: Provider })

  expect(result.current).toEqual([])
})

test('useNavigation passes an empty list to transformNavigation while the manifest loads', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({
      navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
    }),
  })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider({ initialPath: '/reports', fetch: server.fetch })

  const { result } = await renderHook(
    () => useNavigation((entries) => [...entries, { label: 'Reports', to: '/reports' }]),
    { wrapper: Provider }
  )

  expect(result.current).toEqual([{ label: 'Reports', to: '/reports', active: true }])
})

test('useNavigation marks no entry active on an unmatched non-view path', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({
      navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
    }),
  })
  const { Provider } = createDataTestProvider({ initialPath: '/settings', fetch: server.fetch })

  const { result } = await renderHook(
    () => useNavigation((entries) => [...entries, { label: 'Reports', to: '/reports' }]),
    { wrapper: Provider }
  )

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'Invoices', to: '/invoices/index', active: false },
      { label: 'Reports', to: '/reports', active: false },
    ])
})

test('useNavigation outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useNavigation())

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
