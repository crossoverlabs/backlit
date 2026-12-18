import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render, renderHook } from 'vitest-browser-react'

import {
  E_MISSING_DATA_PROVIDER,
  useIsBacklitBusy,
  useManifest,
  useRouter,
} from '../../src/main.ts'
import { ViewProbe } from '../helpers/data_probes.tsx'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { createDelayedRouter } from '../helpers/delayed_router.tsx'
import {
  createManifestResponse,
  createTestServer,
  errorResponse,
  noteBlock,
  successResponse,
  zoneNode,
} from '../helpers/test_server.ts'

test('useIsBacklitBusy gives false when no request or navigation is pending', async () => {
  const server = createTestServer({ '/backlit/manifest': createManifestResponse() })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/index',
    fetch: server.fetch,
  })

  const { result } = await renderHook(() => useIsBacklitBusy(), { wrapper: Provider })

  expect(result.current).toBe(false)
})

test('useIsBacklitBusy gives true while the manifest loads', async () => {
  const server = createTestServer({ '/backlit/manifest': createManifestResponse() })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/index',
    fetch: server.fetch,
  })

  const { result } = await renderHook(
    () => {
      useManifest()
      return useIsBacklitBusy()
    },
    { wrapper: Provider }
  )

  await expect.poll(() => result.current).toBe(true)
})

test('useIsBacklitBusy gives false after the manifest finishes loading', async () => {
  const server = createTestServer({ '/backlit/manifest': createManifestResponse() })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/index',
    fetch: server.fetch,
  })
  const { result } = await renderHook(
    () => {
      useManifest()
      return useIsBacklitBusy()
    },
    { wrapper: Provider }
  )
  await expect.poll(() => result.current).toBe(true)

  server.sendNextResponse('/backlit/manifest')

  await expect.poll(() => result.current).toBe(false)
})

test('useIsBacklitBusy gives true while a view loads', async () => {
  function BusyProbe() {
    return <p>busy: {useIsBacklitBusy() ? 'yes' : 'no'}</p>
  }

  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  server.delayResponses('/backlit/views/invoices/show/42')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })

  await render(
    <>
      <ViewProbe />
      <BusyProbe />
    </>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('busy: yes', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy gives false after a view finishes loading', async () => {
  function BusyProbe() {
    return <p>busy: {useIsBacklitBusy() ? 'yes' : 'no'}</p>
  }

  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
  })
  server.delayResponses('/backlit/views/invoices/show/42')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })
  await render(
    <>
      <ViewProbe />
      <BusyProbe />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('busy: yes', { exact: true })).toBeVisible()

  server.sendNextResponse('/backlit/views/invoices/show/42')

  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  await expect.element(page.getByText('busy: no', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy gives false after a view request fails', async () => {
  function BusyProbe() {
    return <p>busy: {useIsBacklitBusy() ? 'yes' : 'no'}</p>
  }

  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': errorResponse(500, 'Server error'),
  })
  server.delayResponses('/backlit/views/invoices/show/42')
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: server.fetch,
  })

  await render(
    <>
      <ViewProbe />
      <BusyProbe />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('busy: yes', { exact: true })).toBeVisible()

  server.sendNextResponse('/backlit/views/invoices/show/42')

  await expect.element(page.getByText('view state: error', { exact: true })).toBeVisible()
  await expect.element(page.getByText('busy: no', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy gives true while a zone refreshes', async () => {
  function BusyProbe() {
    return <p>busy: {useIsBacklitBusy() ? 'yes' : 'no'}</p>
  }

  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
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
      <ViewProbe />
      <BusyProbe />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(page.getByText('busy: no', { exact: true })).toBeVisible()

  server.delayResponses('/backlit/zones/invoices/payments/42')
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('busy: yes', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy gives false after a zone refresh finishes', async () => {
  function BusyProbe() {
    return <p>busy: {useIsBacklitBusy() ? 'yes' : 'no'}</p>
  }

  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([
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
      <ViewProbe />
      <BusyProbe />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()
  server.delayResponses('/backlit/zones/invoices/payments/42')
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect.element(page.getByText('busy: yes', { exact: true })).toBeVisible()

  server.sendNextResponse('/backlit/zones/invoices/payments/42')

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('busy: no', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy gives true while a router navigation is pending', async () => {
  function CustomersLink() {
    const { Link } = useRouter()
    return <Link to="/customers/index">Customers</Link>
  }
  function BusyProbe() {
    return <p>busy: {useIsBacklitBusy() ? 'yes' : 'no'}</p>
  }

  const server = createTestServer({})
  const delayedRouter = createDelayedRouter('/invoices/index')
  const { Provider } = createDataTestProvider({
    fetch: server.fetch,
    router: delayedRouter.router,
  })
  await render(
    <>
      <CustomersLink />
      <BusyProbe />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('busy: no', { exact: true })).toBeVisible()

  delayedRouter.delayNavigation()
  await userEvent.click(page.getByRole('link', { name: 'Customers' }))

  await expect.element(page.getByText('busy: yes', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy gives false after a router navigation completes', async () => {
  function CustomersLink() {
    const { Link } = useRouter()
    return <Link to="/customers/index">Customers</Link>
  }
  function BusyProbe() {
    return <p>busy: {useIsBacklitBusy() ? 'yes' : 'no'}</p>
  }

  const server = createTestServer({})
  const delayedRouter = createDelayedRouter('/invoices/index')
  const { Provider } = createDataTestProvider({
    fetch: server.fetch,
    router: delayedRouter.router,
  })
  await render(
    <>
      <CustomersLink />
      <BusyProbe />
    </>,
    { wrapper: Provider }
  )
  delayedRouter.delayNavigation()
  await userEvent.click(page.getByRole('link', { name: 'Customers' }))
  await expect.element(page.getByText('busy: yes', { exact: true })).toBeVisible()

  delayedRouter.completeNextNavigation()

  await expect.element(page.getByText('busy: no', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy stays true while a view request is still running after a router navigation completes', async () => {
  function BusyProbe() {
    return <p>busy: {useIsBacklitBusy() ? 'yes' : 'no'}</p>
  }

  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const delayedRouter = createDelayedRouter('/invoices/show/42')
  const { Provider } = createDataTestProvider({
    fetch: server.fetch,
    router: delayedRouter.router,
  })
  await render(
    <>
      <ViewProbe links={['/customers/index']} />
      <BusyProbe />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  delayedRouter.delayNavigation()
  server.delayResponses('/backlit/views/customers/index')
  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))
  await expect.element(page.getByText('busy: yes', { exact: true })).toBeVisible()

  delayedRouter.completeNextNavigation()
  await expect.poll(() => server.requestsForUrl('/backlit/views/customers/index').length).toBe(1)

  await expect.element(page.getByText('busy: yes', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy gives false after the navigated view finishes loading', async () => {
  function BusyProbe() {
    return <p>busy: {useIsBacklitBusy() ? 'yes' : 'no'}</p>
  }

  const server = createTestServer({
    '/backlit/manifest': createManifestResponse(),
    '/backlit/views/invoices/show/42': successResponse([noteBlock('Invoice 42')]),
    '/backlit/views/customers/index': successResponse([noteBlock('Northwind')]),
  })
  const delayedRouter = createDelayedRouter('/invoices/show/42')
  const { Provider } = createDataTestProvider({
    fetch: server.fetch,
    router: delayedRouter.router,
  })
  await render(
    <>
      <ViewProbe links={['/customers/index']} />
      <BusyProbe />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  delayedRouter.delayNavigation()
  server.delayResponses('/backlit/views/customers/index')
  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))
  delayedRouter.completeNextNavigation()
  await expect.poll(() => server.requestsForUrl('/backlit/views/customers/index').length).toBe(1)

  server.sendNextResponse('/backlit/views/customers/index')

  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()
  await expect.element(page.getByText('busy: no', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useIsBacklitBusy())

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
