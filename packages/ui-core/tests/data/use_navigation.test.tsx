import { http, HttpResponse } from 'msw'
import { expect, onTestFinished } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import {
  createMemoryRouter,
  E_MISSING_DATA_PROVIDER,
  RouterProvider,
  useNavigation,
  useRouter,
} from '../../src/main.ts'
import { appManifest, BACKLIT_MEDIA_TYPE } from '../fixtures/responses.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { test } from '../helpers/test.ts'

test('useNavigation gives the entries of the manifest and marks the matching path active', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [
            { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Customers', to: { resource: 'customers', view: 'index' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/index' })

  const { result } = await renderHook(() => useNavigation(), { wrapper: Provider })

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'Invoices', to: '/invoices/index', active: true },
      { label: 'Customers', to: '/customers/index', active: false },
    ])
})

test('at the root path, useNavigation marks only the home view entry active even when another entry shares its resource', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          home: { resource: 'invoices', view: 'overdue' },
          navigation: [
            { label: 'All invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Overdue', to: { resource: 'invoices', view: 'overdue' } },
            { label: 'Customers', to: { resource: 'customers', view: 'index' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/' })

  const { result } = await renderHook(() => useNavigation(), { wrapper: Provider })

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'All invoices', to: '/invoices/index', active: false },
      { label: 'Overdue', to: '/invoices/overdue', active: true },
      { label: 'Customers', to: '/customers/index', active: false },
    ])
})

test('useNavigation marks a manifest entry active on another view of its resource', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [
            { label: 'Credit notes', to: { resource: 'credit notes', view: 'index' } },
            { label: 'Customers', to: { resource: 'customers', view: 'index' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/credit%20notes/show/42' })

  const { result } = await renderHook(() => useNavigation(), { wrapper: Provider })

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'Credit notes', to: '/credit%20notes/index', active: true },
      { label: 'Customers', to: '/customers/index', active: false },
    ])
})

test('useNavigation prefixes manifest paths with basePath and matches resource views under it', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [
            { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Customers', to: { resource: 'customers', view: 'index' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/admin/invoices/show/42',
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

test('when two manifest entries share a resource, useNavigation marks only the exact view active', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [
            { label: 'All invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Overdue', to: { resource: 'invoices', view: 'overdue' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/overdue' })

  const { result } = await renderHook(() => useNavigation(), { wrapper: Provider })

  await expect
    .poll(() => result.current)
    .toEqual([
      { label: 'All invoices', to: '/invoices/index', active: false },
      { label: 'Overdue', to: '/invoices/overdue', active: true },
    ])
})

test('useNavigation passes manifest entries through transformNavigation so a custom page can be added', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/reports' })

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

test('a custom entry is active only on its own path, not on another path with the same first segment', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/reports/yearly' })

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

test('when a custom entry links to the root path, only that custom entry is active at "/"', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          home: { resource: 'invoices', view: 'index' },
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/' })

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

test('useNavigation updates the active entry when the person navigates to another page', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [
            { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Customers', to: { resource: 'customers', view: 'index' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/index' })
  const { result } = await renderHook(
    () => ({
      entries: useNavigation(),
      navigate: useRouter().useNavigate(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.entries)
    .toEqual([
      { label: 'Invoices', to: '/invoices/index', active: true },
      { label: 'Customers', to: '/customers/index', active: false },
    ])

  result.current.navigate('/customers/index')

  await expect
    .poll(() => result.current.entries)
    .toEqual([
      { label: 'Invoices', to: '/invoices/index', active: false },
      { label: 'Customers', to: '/customers/index', active: true },
    ])
})

test('useNavigation gives an empty list while the manifest loads without transformNavigation', async ({
  worker,
}) => {
  const pendingManifest = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', async () => {
      await pendingManifest.promise
      return HttpResponse.json(
        {
          ...appManifest,
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingManifest.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/index' })

  const { result } = await renderHook(() => useNavigation(), { wrapper: Provider })

  expect(result.current).toEqual([])
})

test('useNavigation passes an empty list to transformNavigation while the manifest loads', async ({
  worker,
}) => {
  const pendingManifest = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', async () => {
      await pendingManifest.promise
      return HttpResponse.json(
        {
          ...appManifest,
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingManifest.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/reports' })

  const { result } = await renderHook(
    () => useNavigation((entries) => [...entries, { label: 'Reports', to: '/reports' }]),
    { wrapper: Provider }
  )

  expect(result.current).toEqual([{ label: 'Reports', to: '/reports', active: true }])
})

test('useNavigation marks no entry active on an unmatched non-view path', async ({ worker }) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/settings' })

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
  const router = createMemoryRouter('/')
  const rendering = renderHook(() => useNavigation(), {
    wrapper: ({ children }) => <RouterProvider router={router}>{children}</RouterProvider>,
  })

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
