import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import {
  backlitAt,
  fakeServer,
  ManifestProbe,
  moveClock,
  RefreshButton,
  startFakeClock,
  success,
  ViewAddressProbe,
  ViewProbe,
  ZoneProbe,
} from './helpers/backlit_server.tsx'
import { noteBlock, totalsZone } from './helpers/blocks.tsx'
import { E_MISSING_DATA_PROVIDER } from '../src/main.ts'

test('with the endpoint "/api/admin", useManifest requests "/api/admin/manifest" through the fetch of the app, and gives "Acme admin"', async () => {
  const server = fakeServer({}, '/api/admin')
  const { Provider } = backlitAt('/', { endpoint: '/api/admin', fetch: server.fetch })

  await render(<ManifestProbe />, { wrapper: Provider })

  await expect.element(page.getByText('manifest: Acme admin')).toBeVisible()
  await expect.element(page.getByText('manifest state: ready')).toBeVisible()
  expect(server.calls).toEqual(['/api/admin/manifest'])
})

test('with no fetch, useManifest requests "/backlit/manifest" of the server through the fetch of the platform', async () => {
  const { Provider } = backlitAt('/')

  await render(<ManifestProbe />, { wrapper: Provider })

  await expect.element(page.getByText('manifest: Acme admin', { exact: true })).toBeVisible()
  await expect.element(page.getByText('manifest state: ready', { exact: true })).toBeVisible()
})

test('a custom threshold marks the manifest request as slow at 500 ms and not at 499 ms', async () => {
  startFakeClock()
  const server = fakeServer()
  server.hold('/backlit/manifest')
  const { Provider } = backlitAt('/', { fetch: server.fetch, slowAfterMilliseconds: 500 })
  await render(<ManifestProbe />, { wrapper: Provider })

  await moveClock(499)
  await expect.element(page.getByText('manifest slow: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('manifest slow: yes', { exact: true })).toBeVisible()
})

test('the default threshold marks the manifest request as slow at 3000 ms and not at 2999 ms', async () => {
  startFakeClock()
  const server = fakeServer()
  server.hold('/backlit/manifest')
  const { Provider } = backlitAt('/', { fetch: server.fetch })
  await render(<ManifestProbe />, { wrapper: Provider })

  await moveClock(2999)
  await expect.element(page.getByText('manifest slow: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('manifest slow: yes', { exact: true })).toBeVisible()
})

test.each([
  {
    basePath: '/admin',
    path: '/admin/invoices/show/42',
    address: { resource: 'invoices', view: 'show', args: ['42'] },
  },
  {
    basePath: '/admin',
    path: '/admin',
    address: { resource: 'invoices', view: 'index', args: [] },
  },
])(
  'with basePath $basePath, useViewAddress at $path gives $address',
  async ({ basePath, path, address }) => {
    const server = fakeServer()
    const { Provider } = backlitAt(path, { fetch: server.fetch, basePath })

    await render(<ViewAddressProbe />, { wrapper: Provider })

    await expect
      .element(page.getByText(`address: ${JSON.stringify(address)}`, { exact: true }))
      .toBeVisible()
  }
)

test('with no basePath, useViewAddress at "/invoices/show/42" gives the view "invoices.show" with the arg "42"', async () => {
  const server = fakeServer()
  const { Provider } = backlitAt('/invoices/show/42', { fetch: server.fetch })

  await render(<ViewAddressProbe />, { wrapper: Provider })

  await expect
    .element(
      page.getByText(
        `address: ${JSON.stringify({ resource: 'invoices', view: 'show', args: ['42'] })}`
      )
    )
    .toBeVisible()
})

test('useView at "/invoices/show/42" requests "/backlit/views/invoices/show/42", and shows its note "Invoice 42"', async () => {
  const server = fakeServer({
    '/backlit/views/invoices/show/42': success([noteBlock('Invoice 42')]),
  })
  const { Provider } = backlitAt('/invoices/show/42', { fetch: server.fetch })

  await render(<ViewProbe />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  await expect.element(page.getByText('view state: ready', { exact: true })).toBeVisible()
  expect(server.calls).toEqual(['/backlit/manifest', '/backlit/views/invoices/show/42'])
})

test('useZone shows the note "Total 120" that its parent sends inline, with no request', async () => {
  const server = fakeServer()
  const { Provider } = backlitAt('/', { fetch: server.fetch })

  await render(<ZoneProbe node={totalsZone([noteBlock('Total 120')])} />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Total 120' })).toBeVisible()
  await expect.element(page.getByText('zone state: ready', { exact: true })).toBeVisible()
  expect(server.calls).toEqual([])
})

test('useManifest outside a BacklitProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = render(<ManifestProbe />)

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
})

test('with the endpoint "/api/admin" and basePath "/admin", useView at "/admin/invoices/show/42" requests "/api/admin/views/invoices/show/42"', async () => {
  const server = fakeServer(
    { '/api/admin/views/invoices/show/42': success([noteBlock('Invoice 42')]) },
    '/api/admin'
  )
  const { Provider } = backlitAt('/admin/invoices/show/42', {
    endpoint: '/api/admin',
    basePath: '/admin',
    fetch: server.fetch,
  })

  await render(<ViewProbe />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  expect(server.calls).toEqual(['/api/admin/manifest', '/api/admin/views/invoices/show/42'])
})

test('useRefresh reloads the mounted view through BacklitProvider and shows its new note "Invoice 42 paid"', async () => {
  const server = fakeServer({
    '/backlit/views/invoices/show/42': success([noteBlock('Invoice 42')]),
  })
  const { Provider } = backlitAt('/invoices/show/42', { fetch: server.fetch })

  await render(
    <>
      <ViewProbe />
      <RefreshButton label="Refresh view" />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()

  server.set('/backlit/views/invoices/show/42', success([noteBlock('Invoice 42 paid')]))
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByRole('heading', { name: 'Invoice 42 paid' })).toBeVisible()
  expect(server.calls).toEqual([
    '/backlit/manifest',
    '/backlit/views/invoices/show/42',
    '/backlit/views/invoices/show/42',
  ])
})

test('useRefresh with zones reloads the named zone through BacklitProvider and shows its new note "Total 180"', async () => {
  const server = fakeServer({
    '/backlit/zones/invoices/totals/42': success([totalsZone([noteBlock('Total 180')])]),
  })
  const { Provider } = backlitAt('/', { fetch: server.fetch })

  await render(
    <>
      <ZoneProbe node={totalsZone([noteBlock('Total 120')])} />
      <RefreshButton label="Refresh totals" target={{ zones: ['invoices.totals:42'] }} />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Total 120' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh totals' }))

  await expect.element(page.getByRole('heading', { name: 'Total 180' })).toBeVisible()
  expect(server.calls).toEqual(['/backlit/zones/invoices/totals/42'])
})

test('useRefresh outside a BacklitProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = render(<RefreshButton label="Refresh" />)

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
})
