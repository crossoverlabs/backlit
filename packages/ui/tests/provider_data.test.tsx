import { expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import {
  backlitAt,
  fakeServer,
  ManifestProbe,
  moveClock,
  startFakeClock,
  replacePlatformFetch,
  ViewAddressProbe,
} from './helpers/backlit_server.tsx'

test('useManifest requests "/backlit/manifest" through the fetch of the app, and gives "Acme admin"', async () => {
  const server = fakeServer()
  const { Provider } = backlitAt('/', { fetch: server.fetch })

  await render(<ManifestProbe />, { wrapper: Provider })

  await expect.element(page.getByText('manifest: Acme admin')).toBeVisible()
  await expect.element(page.getByText('manifest state: ready')).toBeVisible()
  expect(server.calls).toEqual(['/backlit/manifest'])
})

test('with no fetch, useManifest requests "/backlit/manifest" through the fetch of the platform', async () => {
  const server = fakeServer()
  replacePlatformFetch(server.fetch)
  const { Provider } = backlitAt('/')

  await render(<ManifestProbe />, { wrapper: Provider })

  await expect.element(page.getByText('manifest: Acme admin')).toBeVisible()
  expect(server.calls).toEqual(['/backlit/manifest'])
})

test('with slowAfter 500, the manifest request is not slow at 499 ms, and is slow at 500 ms', async () => {
  startFakeClock()
  const server = fakeServer()
  server.hold('/backlit/manifest')
  const { Provider } = backlitAt('/', { fetch: server.fetch, slowAfter: 500 })
  await render(<ManifestProbe />, { wrapper: Provider })

  await moveClock(499)
  await expect.element(page.getByText('manifest slow: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('manifest slow: yes', { exact: true })).toBeVisible()
})

test('with no slowAfter, the manifest request is not slow at 2999 ms, and is slow at 3000 ms', async () => {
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
