import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import {
  createDataTestProvider,
  createTestServer,
  MANIFEST_RESPONSE,
  ViewAddressProbe,
} from '../helpers/data.tsx'

test.each([
  ['', '/invoices/show/42', { resource: 'invoices', view: 'show', args: ['42'] }],
  ['', '/invoices/index', { resource: 'invoices', view: 'index', args: [] }],
  ['', '/invoices/show/a%2Fb', { resource: 'invoices', view: 'show', args: ['a/b'] }],
  ['', '/', { resource: 'invoices', view: 'index', args: [] }],
  ['', '/invoices', null],
  ['', '/invoices/show/%E0%A4%A', null],
  ['/admin', '/admin', { resource: 'invoices', view: 'index', args: [] }],
  ['/admin', '/admin/', { resource: 'invoices', view: 'index', args: [] }],
  [
    '/admin',
    '/admin/customers/show/7/notes',
    { resource: 'customers', view: 'show', args: ['7', 'notes'] },
  ],
  ['/admin/', '/admin/customers/index', { resource: 'customers', view: 'index', args: [] }],
  ['/admin', '/administrator/customers/index', null],
  ['/admin', '/reports/sales/2026', null],
])(
  'with the base path "%s", useViewAddress gives the address of "%s" as %j',
  async (basePath, path, address) => {
    const server = createTestServer({ '/backlit/manifest': MANIFEST_RESPONSE })
    const { Provider } = createDataTestProvider(path, server, { basePath })

    await render(<ViewAddressProbe />, { wrapper: Provider })

    await expect
      .element(page.getByText(`address: ${JSON.stringify(address)}`, { exact: true }))
      .toBeVisible()
  }
)

test('useViewAddress gives null at the base path while the manifest loads', async () => {
  const server = createTestServer({ '/backlit/manifest': MANIFEST_RESPONSE })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider('/', server)

  await render(<ViewAddressProbe />, { wrapper: Provider })

  await expect.element(page.getByText('address: null', { exact: true })).toBeVisible()
})
