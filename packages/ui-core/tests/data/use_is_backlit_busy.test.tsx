import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { E_MISSING_DATA_PROVIDER } from '../../src/main.ts'
import {
  CUSTOMERS,
  createDataTestProvider,
  createTestServer,
  createNavigationController,
  INVOICE,
  invoiceServer,
  MANIFEST,
  ManifestProbe,
  NavigationProbe,
  PAYMENTS,
  BusyStateProbe,
  refreshZone,
  ViewProbe,
} from '../helpers/data.tsx'

test('useIsBacklitBusy gives false when no request or navigation is pending', async () => {
  const server = createTestServer({ '/backlit/manifest': MANIFEST })
  const { Provider } = createDataTestProvider('/invoices/index', server)

  await render(<BusyStateProbe />, { wrapper: Provider })

  await expect.element(page.getByText('progress: no', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy gives true while the manifest loads and false after it loads', async () => {
  const server = createTestServer({ '/backlit/manifest': MANIFEST })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider('/invoices/index', server)

  await render(
    <>
      <ManifestProbe />
      <BusyStateProbe />
    </>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('progress: yes', { exact: true })).toBeVisible()

  server.sendNextResponse('/backlit/manifest')

  await expect.element(page.getByText('progress: no', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy gives true while a view loads and false after it finishes', async () => {
  const server = invoiceServer()
  server.delayResponses(INVOICE)
  const { Provider } = createDataTestProvider('/invoices/show/42', server)

  await render(
    <>
      <ViewProbe />
      <BusyStateProbe />
    </>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('progress: yes', { exact: true })).toBeVisible()

  server.sendNextResponse(INVOICE)

  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  await expect.element(page.getByText('progress: no', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy gives false after a view request fails', async () => {
  const server = invoiceServer()
  server.setResponse(INVOICE, {
    status: 500,
    body: { backlit: '0.4.0', type: 'error', status: 500, message: 'Server error' },
  })
  server.delayResponses(INVOICE)
  const { Provider } = createDataTestProvider('/invoices/show/42', server)

  await render(
    <>
      <ViewProbe />
      <BusyStateProbe />
    </>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('progress: yes', { exact: true })).toBeVisible()

  server.sendNextResponse(INVOICE)

  await expect.element(page.getByText('view state: error', { exact: true })).toBeVisible()
  await expect.element(page.getByText('progress: no', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy gives true while a zone refreshes and false after it finishes', async () => {
  const server = invoiceServer()
  const { Provider } = createDataTestProvider('/invoices/show/42', server)

  await render(
    <>
      <ViewProbe />
      <BusyStateProbe />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('progress: no', { exact: true })).toBeVisible()

  server.delayResponses(PAYMENTS)
  await refreshZone('payments')

  await expect.element(page.getByText('progress: yes', { exact: true })).toBeVisible()

  server.sendNextResponse(PAYMENTS)

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('progress: no', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy gives true while a router navigation is pending and false after it completes', async () => {
  const server = createTestServer({ '/backlit/manifest': MANIFEST })
  const navigationController = createNavigationController('/invoices/index')
  const { Provider } = createDataTestProvider('/invoices/index', server, {
    router: navigationController.router,
  })

  await render(
    <>
      <NavigationProbe links={['/customers/index']} />
      <BusyStateProbe />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('progress: no', { exact: true })).toBeVisible()

  navigationController.delayNavigation()
  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))

  await expect.element(page.getByText('progress: yes', { exact: true })).toBeVisible()

  navigationController.completeNextNavigation()

  await expect.element(page.getByText('progress: no', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy stays true while a view request is still running after a router navigation completes', async () => {
  const server = invoiceServer()
  const navigationController = createNavigationController('/invoices/show/42')
  const { Provider } = createDataTestProvider('/invoices/show/42', server, {
    router: navigationController.router,
  })

  await render(
    <>
      <ViewProbe links={['/customers/index']} />
      <BusyStateProbe />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('Invoice 42', { exact: true })).toBeVisible()
  await expect.element(page.getByText('progress: no', { exact: true })).toBeVisible()

  navigationController.delayNavigation()
  server.delayResponses(CUSTOMERS)
  await userEvent.click(page.getByRole('link', { name: 'Go to /customers/index' }))
  await expect.element(page.getByText('progress: yes', { exact: true })).toBeVisible()

  navigationController.completeNextNavigation()
  await expect.poll(() => server.requestsForUrl(CUSTOMERS).length).toBe(1)
  await expect.element(page.getByText('progress: yes', { exact: true })).toBeVisible()

  server.sendNextResponse(CUSTOMERS)

  await expect.element(page.getByText('Northwind', { exact: true })).toBeVisible()
  await expect.element(page.getByText('progress: no', { exact: true })).toBeVisible()
})

test('useIsBacklitBusy outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = render(<BusyStateProbe />)

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
