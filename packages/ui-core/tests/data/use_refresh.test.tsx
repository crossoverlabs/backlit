import type { Slot, ZoneNode } from '@usebacklit/protocol'
import { http, HttpResponse } from 'msw'
import { expect, onTestFinished } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import {
  E_MISSING_DATA_PROVIDER,
  useManifest,
  useRefresh,
  useView,
  useZone,
} from '../../src/main.ts'
import { appManifest, BACKLIT_MEDIA_TYPE, successResponse } from '../fixtures/responses.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { test } from '../helpers/test.ts'

test('refresh with no target reloads every view on the page and leaves the manifest alone', async ({
  worker,
}) => {
  let manifestRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequestCount += 1
      return HttpResponse.json(
        { ...appManifest, title: 'Acme admin' },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      manifest: useManifest(),
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      customers: useView({ resource: 'customers', view: 'index' }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.invoice.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])
  await expect
    .poll(() => result.current.customers.content)
    .toEqual([{ kind: 'note', text: 'Northwind' }])
  await expect.poll(() => result.current.manifest.manifest?.title).toBe('Acme admin')
  worker.use(
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42 v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )

  await result.current.refresh()

  await expect
    .poll(() => result.current.invoice.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42 v2' }])
  await expect
    .poll(() => result.current.customers.content)
    .toEqual([{ kind: 'note', text: 'Northwind v2' }])
  expect(manifestRequestCount).toBe(1)
})

test('refresh with zones reloads only the zones with those IDs', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const totalsZone: ZoneNode = {
    kind: 'zone',
    id: 'totals',
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Total $50' }] as unknown as Slot },
  }
  const notesZone: ZoneNode = {
    kind: 'zone',
    id: 'notes',
    address: { resource: 'invoices', zone: 'notes', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Note v1' }] as unknown as Slot },
  }
  let invoiceRequestCount = 0
  let notesRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () => {
      invoiceRequestCount += 1
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ kind: 'note', text: 'Invoice 42' }, paymentsZone, totalsZone, notesZone],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/totals/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...totalsZone, slots: { content: [{ kind: 'note', text: 'Total $150' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/notes/42', () => {
      notesRequestCount += 1
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...notesZone, slots: { content: [{ kind: 'note', text: 'Note v2' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      payments: useZone(paymentsZone),
      totals: useZone(totalsZone),
      notes: useZone(notesZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.state).toBe('ready')
  worker.use(
    http.get('/backlit/views/invoices/show/42', () => {
      invoiceRequestCount += 1
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42 v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  await result.current.refresh({ zones: ['payments', 'totals'] })

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  await expect
    .poll(() => result.current.totals.content)
    .toEqual([{ kind: 'note', text: 'Total $150' }])
  expect(result.current.notes.content).toEqual([{ kind: 'note', text: 'Note v1' }])
  expect(result.current.invoice.content).toEqual([
    { kind: 'note', text: 'Invoice 42' },
    paymentsZone,
    totalsZone,
    notesZone,
  ])
  expect(invoiceRequestCount).toBe(1)
  expect(notesRequestCount).toBe(0)
})

test('refresh with an empty zones list sends no requests and resolves', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  let invoiceRequestCount = 0
  let paymentsRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () => {
      invoiceRequestCount += 1
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }, paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', () => {
      paymentsRequestCount += 1
      return new HttpResponse(null, { status: 500 })
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.state).toBe('ready')

  await result.current.refresh({ zones: [] })

  expect(invoiceRequestCount).toBe(1)
  expect(paymentsRequestCount).toBe(0)
})

test('refresh with a view address reloads only that view', async ({ worker }) => {
  let invoiceRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () => {
      invoiceRequestCount += 1
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      customers: useView({ resource: 'customers', view: 'index' }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.invoice.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])
  await expect
    .poll(() => result.current.customers.content)
    .toEqual([{ kind: 'note', text: 'Northwind' }])
  worker.use(
    http.get('/backlit/views/invoices/show/42', () => {
      invoiceRequestCount += 1
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42 v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )

  await result.current.refresh({ resource: 'customers', view: 'index' })

  await expect
    .poll(() => result.current.customers.content)
    .toEqual([{ kind: 'note', text: 'Northwind v2' }])
  expect(result.current.invoice.content).toEqual([{ kind: 'note', text: 'Invoice 42' }])
  expect(invoiceRequestCount).toBe(1)
})

test('refresh with a view address matches its args exactly', async ({ worker }) => {
  let invoice99RequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/show/99', () => {
      invoice99RequestCount += 1
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 99' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      invoice42: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      invoice99: useView({ resource: 'invoices', view: 'show', args: ['99'] }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.invoice42.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])
  await expect
    .poll(() => result.current.invoice99.content)
    .toEqual([{ kind: 'note', text: 'Invoice 99' }])
  worker.use(
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42 v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/show/99', () => {
      invoice99RequestCount += 1
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 99 v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  await result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })

  await expect
    .poll(() => result.current.invoice42.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42 v2' }])
  expect(result.current.invoice99.content).toEqual([{ kind: 'note', text: 'Invoice 99' }])
  expect(invoice99RequestCount).toBe(1)
})

test('refresh with a view address matches its args exactly and skips views with longer args', async ({
  worker,
}) => {
  let invoiceNotesRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/show/42/notes', () => {
      invoiceNotesRequestCount += 1
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42 notes' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      invoiceNotes: useView({ resource: 'invoices', view: 'show', args: ['42', 'notes'] }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.invoice.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])
  await expect
    .poll(() => result.current.invoiceNotes.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42 notes' }])
  worker.use(
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42 v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/show/42/notes', () => {
      invoiceNotesRequestCount += 1
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42 notes v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  await result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })

  await expect
    .poll(() => result.current.invoice.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42 v2' }])
  expect(result.current.invoiceNotes.content).toEqual([{ kind: 'note', text: 'Invoice 42 notes' }])
  expect(invoiceNotesRequestCount).toBe(1)
})

test('refresh with args [] reloads a view mounted without args', async ({ worker }) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/customers/index' })
  const { result } = await renderHook(
    () => ({
      customers: useView({ resource: 'customers', view: 'index' }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.customers.content)
    .toEqual([{ kind: 'note', text: 'Northwind' }])
  worker.use(
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )

  await result.current.refresh({ resource: 'customers', view: 'index', args: [] })

  await expect
    .poll(() => result.current.customers.content)
    .toEqual([{ kind: 'note', text: 'Northwind v2' }])
})

test('the promise of refresh with no target resolves only after every view on the page has come', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      customers: useView({ resource: 'customers', view: 'index' }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.invoice.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])
  await expect
    .poll(() => result.current.customers.content)
    .toEqual([{ kind: 'note', text: 'Northwind' }])
  const pendingInvoice = Promise.withResolvers<undefined>()
  const pendingCustomers = Promise.withResolvers<undefined>()
  let invoiceRefreshCount = 0
  let customersRefreshCount = 0
  worker.use(
    http.get('/backlit/views/invoices/show/42', async () => {
      invoiceRefreshCount += 1
      await pendingInvoice.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42 v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/views/customers/index', async () => {
      customersRefreshCount += 1
      await pendingCustomers.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingInvoice.resolve(undefined)
    pendingCustomers.resolve(undefined)
  })

  let isRefreshDone = false
  const refreshPromise = result.current.refresh().then(() => {
    isRefreshDone = true
  })
  await expect.poll(() => invoiceRefreshCount).toBe(1)
  await expect.poll(() => customersRefreshCount).toBe(1)

  pendingInvoice.resolve(undefined)
  await expect
    .poll(() => result.current.invoice.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42 v2' }])
  expect(isRefreshDone).toBe(false)

  pendingCustomers.resolve(undefined)
  await refreshPromise
  expect(isRefreshDone).toBe(true)
  await expect
    .poll(() => result.current.customers.content)
    .toEqual([{ kind: 'note', text: 'Northwind v2' }])
})

test('the promise of refresh resolves only after the reloaded view content has come', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.invoice.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])
  const pendingInvoice = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingInvoice.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42 v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingInvoice.resolve(undefined)
  })

  let isRefreshDone = false
  const refreshPromise = result.current
    .refresh({ resource: 'invoices', view: 'show', args: ['42'] })
    .then(() => {
      isRefreshDone = true
    })

  await expect.poll(() => result.current.invoice.state).toBe('refreshing')
  expect(isRefreshDone).toBe(false)
  expect(result.current.invoice.content).toEqual([{ kind: 'note', text: 'Invoice 42' }])

  pendingInvoice.resolve(undefined)

  await refreshPromise
  expect(isRefreshDone).toBe(true)
  await expect
    .poll(() => result.current.invoice.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42 v2' }])
})

test('the promise of refresh resolves only after every requested zone has come', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const totalsZone: ZoneNode = {
    kind: 'zone',
    id: 'totals',
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Total $50' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const pendingTotals = Promise.withResolvers<undefined>()
  let paymentsRequestCount = 0
  let totalsRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      paymentsRequestCount += 1
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/totals/42', async () => {
      totalsRequestCount += 1
      await pendingTotals.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...totalsZone, slots: { content: [{ kind: 'note', text: 'Total $150' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingPayments.resolve(undefined)
    pendingTotals.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsZone),
      totals: useZone(totalsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  let isRefreshDone = false
  const refreshPromise = result.current.refresh({ zones: ['payments', 'totals'] }).then(() => {
    isRefreshDone = true
  })
  await expect.poll(() => paymentsRequestCount).toBe(1)
  await expect.poll(() => totalsRequestCount).toBe(1)

  pendingPayments.resolve(undefined)
  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  expect(isRefreshDone).toBe(false)

  pendingTotals.resolve(undefined)
  await refreshPromise
  expect(isRefreshDone).toBe(true)
  await expect
    .poll(() => result.current.totals.content)
    .toEqual([{ kind: 'note', text: 'Total $150' }])
})

test('a second refresh of a view aborts the first request', async ({ worker }) => {
  const invoiceSignals: (AbortSignal | null | undefined)[] = []
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: (input, init) => {
      if (input === '/backlit/views/invoices/show/42') {
        invoiceSignals.push(init?.signal)
      }
      return globalThis.fetch(input, init)
    },
  })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.invoice.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])
  const pendingInvoice = Promise.withResolvers<undefined>()
  let refreshRequestCount = 0
  worker.use(
    http.get('/backlit/views/invoices/show/42', async () => {
      refreshRequestCount += 1
      await pendingInvoice.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingInvoice.resolve(undefined)
  })
  void result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })
  await expect.poll(() => refreshRequestCount).toBe(1)

  void result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })
  await expect.poll(() => refreshRequestCount).toBe(2)

  expect(invoiceSignals.map((signal) => signal?.aborted)).toEqual([false, true, false])
})

test('a second refresh of a view shows the second response', async ({ worker }) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.invoice.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])
  const pendingFirstRefresh = Promise.withResolvers<undefined>()
  const pendingSecondRefresh = Promise.withResolvers<undefined>()
  let refreshRequestCount = 0
  worker.use(
    http.get('/backlit/views/invoices/show/42', async () => {
      refreshRequestCount += 1
      await pendingFirstRefresh.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice v2' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingFirstRefresh.resolve(undefined)
    pendingSecondRefresh.resolve(undefined)
  })
  void result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })
  await expect.poll(() => refreshRequestCount).toBe(1)
  worker.use(
    http.get('/backlit/views/invoices/show/42', async () => {
      refreshRequestCount += 1
      await pendingSecondRefresh.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice v3' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  const secondRefresh = result.current.refresh({
    resource: 'invoices',
    view: 'show',
    args: ['42'],
  })
  await expect.poll(() => refreshRequestCount).toBe(2)
  pendingSecondRefresh.resolve(undefined)

  await secondRefresh
  await expect
    .poll(() => result.current.invoice.content)
    .toEqual([{ kind: 'note', text: 'Invoice v3' }])
})

test('a refresh of a view by address aborts the running request of a zone inside it', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'payments',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const paymentsSignals: (AbortSignal | null | undefined)[] = []
  let paymentsRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }, paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      paymentsRequestCount += 1
      await pendingPayments.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingPayments.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: (input, init) => {
      if (input === '/backlit/zones/invoices/payments/42') {
        paymentsSignals.push(init?.signal)
      }
      return globalThis.fetch(input, init)
    },
  })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.state).toBe('ready')
  void result.current.refresh({ zones: ['payments'] })
  await expect.poll(() => paymentsRequestCount).toBe(1)

  await result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })

  await expect.poll(() => paymentsSignals.map((signal) => signal?.aborted)).toEqual([true])
})

test('useRefresh outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useRefresh())

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
