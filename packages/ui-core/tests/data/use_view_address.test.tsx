import { http, HttpResponse } from 'msw'
import { expect, onTestFinished } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import { useViewAddress } from '../../src/main.ts'
import { appManifest, BACKLIT_MEDIA_TYPE } from '../fixtures/responses.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { test } from '../helpers/test.ts'

test.for([
  {
    basePath: '',
    path: '/invoices/show/42',
    address: { resource: 'invoices', view: 'show', args: ['42'] },
    label: 'invoices.show/42',
  },
  {
    basePath: '',
    path: '/invoices/index',
    address: { resource: 'invoices', view: 'index', args: [] },
    label: 'invoices.index',
  },
  {
    basePath: '',
    path: '/invoices/show/a%2Fb',
    address: { resource: 'invoices', view: 'show', args: ['a/b'] },
    label: 'invoices.show/a/b',
  },
  {
    basePath: '',
    path: '/',
    address: { resource: 'invoices', view: 'index', args: [] },
    label: 'home invoices.index',
  },
  { basePath: '', path: '/invoices', address: null, label: 'null' },
  { basePath: '', path: '/invoices/show/%E0%A4%A', address: null, label: 'null' },
  {
    basePath: '/admin',
    path: '/admin',
    address: { resource: 'invoices', view: 'index', args: [] },
    label: 'home invoices.index',
  },
  {
    basePath: '/admin',
    path: '/admin/',
    address: { resource: 'invoices', view: 'index', args: [] },
    label: 'home invoices.index',
  },
  {
    basePath: '/admin',
    path: '/admin/customers/show/7/notes',
    address: { resource: 'customers', view: 'show', args: ['7', 'notes'] },
    label: 'customers.show/7/notes',
  },
  {
    basePath: '/admin/',
    path: '/admin/customers/index',
    address: { resource: 'customers', view: 'index', args: [] },
    label: 'customers.index',
  },
  { basePath: '/admin', path: '/administrator/customers/index', address: null, label: 'null' },
  { basePath: '/admin', path: '/reports/sales/2026', address: null, label: 'null' },
])(
  'with the base path "$basePath", useViewAddress gives $label for "$path"',
  async ({ basePath, path, address }, { worker }) => {
    let manifestRequestCount = 0
    worker.use(
      http.get('/backlit/manifest', () => {
        manifestRequestCount += 1
        return HttpResponse.json(
          { ...appManifest, home: { resource: 'invoices', view: 'index' } },
          { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
        )
      })
    )
    const { Provider } = createDataTestProvider({ initialPath: path, basePath })

    const { result } = await renderHook(() => useViewAddress(), { wrapper: Provider })

    await expect.poll(() => manifestRequestCount).toBe(1)
    await expect.poll(() => result.current).toEqual(address)
  }
)

test('useViewAddress gives null at the base path while the manifest loads', async ({ worker }) => {
  const pendingManifest = Promise.withResolvers<undefined>()
  let manifestRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', async () => {
      manifestRequestCount += 1
      await pendingManifest.promise
      return HttpResponse.json(
        { ...appManifest, home: { resource: 'invoices', view: 'index' } },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingManifest.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/' })

  const { result } = await renderHook(() => useViewAddress(), { wrapper: Provider })

  await expect.poll(() => manifestRequestCount).toBe(1)
  expect(result.current).toBeNull()
})
