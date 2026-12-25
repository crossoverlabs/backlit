import type { EmbedNode, Slot, ZoneNode } from '@usebacklit/protocol'
import { http, HttpResponse } from 'msw'
import { expect, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render, renderHook } from 'vitest-browser-react'

import {
  E_MISSING_DATA_PROVIDER,
  useManifest,
  useRefresh,
  useUrlState,
  useView,
  useZone,
  ZoneScope,
} from '../../src/main.ts'
import { appManifest, BACKLIT_MEDIA_TYPE, successResponse } from '../fixtures/responses.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { createHistoryTestRouter } from '../helpers/history_router.tsx'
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

test('refresh with zoneId reloads only the matching mounted zone instance among identical sibling zones', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  let requestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () => {
      requestCount += 1
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      first: useZone({ kind: 'embed', id: 'payments-1', zone: paymentsZone }),
      second: useZone({ kind: 'embed', id: 'payments-2', zone: paymentsZone }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zoneId: result.current.first.id })

  await expect
    .poll(() => result.current.first.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  expect(result.current.second.content).toEqual([{ kind: 'note', text: 'Paid $0' }])
  expect(requestCount).toBe(1)
})

test('refresh with an unknown zoneId sends no requests and resolves', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  let paymentsRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () => {
      paymentsRequestCount += 1
      return new HttpResponse(null, { status: 500 })
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone({ kind: 'embed', id: 'payments', zone: paymentsZone }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zoneId: 'missing-zone-id' })

  expect(paymentsRequestCount).toBe(0)
  expect(result.current.payments.content).toEqual([{ kind: 'note', text: 'Paid $0' }])
})

test('the promise of refresh with zoneId resolves only after the zone response has come', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  let requestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      requestCount += 1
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
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone({ kind: 'embed', id: 'payments', zone: paymentsZone }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  let isRefreshDone = false
  const refreshPromise = result.current.refresh({ zoneId: result.current.payments.id }).then(() => {
    isRefreshDone = true
  })
  await expect.poll(() => requestCount).toBe(1)
  expect(isRefreshDone).toBe(false)

  pendingPayments.resolve(undefined)
  await refreshPromise
  expect(isRefreshDone).toBe(true)
  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
})

test('refresh with zones reloads every mounted zone matching those addresses and leaves non-matching zones and the view alone', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const totalsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Total $50' }] as unknown as Slot },
  }
  const otherArgZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['99'] },
    slots: { content: [{ kind: 'note', text: 'Invoice 99 paid $0' }] as unknown as Slot },
  }
  const otherResourceZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'orders', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Order 42 paid $0' }] as unknown as Slot },
  }
  let invoiceRequestCount = 0
  let otherArgRequestCount = 0
  let otherResourceRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () => {
      invoiceRequestCount += 1
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { kind: 'note', text: 'Invoice 42' },
            { kind: 'embed', id: 'payments', zone: paymentsZone },
            { kind: 'embed', id: 'totals', zone: totalsZone },
          ],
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
    http.get('/backlit/zones/invoices/payments/99', () => {
      otherArgRequestCount += 1
      return new HttpResponse(null, { status: 500 })
    }),
    http.get('/backlit/zones/orders/payments/42', () => {
      otherResourceRequestCount += 1
      return new HttpResponse(null, { status: 500 })
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      paymentsFirst: useZone({ kind: 'embed', id: 'payments-1', zone: paymentsZone }),
      paymentsSecond: useZone({ kind: 'embed', id: 'payments-2', zone: paymentsZone }),
      totals: useZone({ kind: 'embed', id: 'totals', zone: totalsZone }),
      otherArg: useZone({ kind: 'embed', id: 'other-arg', zone: otherArgZone }),
      otherResource: useZone({ kind: 'embed', id: 'other-resource', zone: otherResourceZone }),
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

  await result.current.refresh({
    zones: [
      { resource: 'invoices', zone: 'payments', args: ['42'] },
      { resource: 'invoices', zone: 'totals', args: ['42'] },
    ],
  })

  await expect
    .poll(() => result.current.paymentsFirst.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  await expect
    .poll(() => result.current.paymentsSecond.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  await expect
    .poll(() => result.current.totals.content)
    .toEqual([{ kind: 'note', text: 'Total $150' }])
  expect(result.current.otherArg.content).toEqual([{ kind: 'note', text: 'Invoice 99 paid $0' }])
  expect(result.current.otherResource.content).toEqual([{ kind: 'note', text: 'Order 42 paid $0' }])
  expect(invoiceRequestCount).toBe(1)
  expect(otherArgRequestCount).toBe(0)
  expect(otherResourceRequestCount).toBe(0)
})

test('refresh with zones matches omitted args with args [] and vice versa', async ({ worker }) => {
  const omittedArgsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'summary' },
    slots: { content: [{ kind: 'note', text: 'Summary v1' }] as unknown as Slot },
  }
  const emptyArgsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'stats', args: [] },
    slots: { content: [{ kind: 'note', text: 'Stats v1' }] as unknown as Slot },
  }
  worker.use(
    http.get('/backlit/zones/invoices/summary', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...omittedArgsZone, slots: { content: [{ kind: 'note', text: 'Summary v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/stats', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...emptyArgsZone, slots: { content: [{ kind: 'note', text: 'Stats v2' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/index' })
  const { result } = await renderHook(
    () => ({
      summary: useZone({ kind: 'embed', id: 'summary', zone: omittedArgsZone }),
      stats: useZone({ kind: 'embed', id: 'stats', zone: emptyArgsZone }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({
    zones: [
      { resource: 'invoices', zone: 'summary', args: [] },
      { resource: 'invoices', zone: 'stats' },
    ],
  })

  await expect
    .poll(() => result.current.summary.content)
    .toEqual([{ kind: 'note', text: 'Summary v2' }])
  await expect
    .poll(() => result.current.stats.content)
    .toEqual([{ kind: 'note', text: 'Stats v2' }])
})

test('refresh with zones matches args exactly and skips zones with longer args', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const paymentDetailZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42', 'wire'] },
    slots: { content: [{ kind: 'note', text: 'Wire v1' }] as unknown as Slot },
  }
  let detailRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42/wire', () => {
      detailRequestCount += 1
      return new HttpResponse(null, { status: 500 })
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone({ kind: 'embed', id: 'payments', zone: paymentsZone }),
      detail: useZone({ kind: 'embed', id: 'detail', zone: paymentDetailZone }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({
    zones: [{ resource: 'invoices', zone: 'payments', args: ['42'] }],
  })

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  expect(result.current.detail.content).toEqual([{ kind: 'note', text: 'Wire v1' }])
  expect(detailRequestCount).toBe(0)
})

test('refresh with duplicate zone addresses sends one request per matching mounted zone', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  let requestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () => {
      requestCount += 1
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone({ kind: 'embed', id: 'payments', zone: paymentsZone }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({
    zones: [
      { resource: 'invoices', zone: 'payments', args: ['42'] },
      { resource: 'invoices', zone: 'payments', args: ['42'] },
    ],
  })

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  expect(requestCount).toBe(1)
})

test('refresh with an empty zones list sends no requests and resolves', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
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
        {
          ...successResponse,
          content: [
            { kind: 'note', text: 'Invoice 42' },
            { kind: 'embed', id: 'payments', zone: paymentsZone },
          ],
        },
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
      payments: useZone({ kind: 'embed', id: 'payments', zone: paymentsZone }),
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

test('the promise of refresh with zones resolves only after every requested zone has come', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const totalsZone: ZoneNode = {
    kind: 'zone',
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
      payments: useZone({ kind: 'embed', id: 'payments', zone: paymentsZone }),
      totals: useZone({ kind: 'embed', id: 'totals', zone: totalsZone }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  let isRefreshDone = false
  const refreshPromise = result.current
    .refresh({
      zones: [
        { resource: 'invoices', zone: 'payments', args: ['42'] },
        { resource: 'invoices', zone: 'totals', args: ['42'] },
      ],
    })
    .then(() => {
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
        {
          ...successResponse,
          content: [
            { kind: 'note', text: 'Invoice 42' },
            { kind: 'embed', id: 'payments', zone: paymentsZone },
          ],
        },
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
      payments: useZone({ kind: 'embed', id: 'payments', zone: paymentsZone }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.state).toBe('ready')
  void result.current.refresh({ zoneId: result.current.payments.id })
  await expect.poll(() => paymentsRequestCount).toBe(1)

  await result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })

  await expect.poll(() => paymentsSignals.map((signal) => signal?.aborted)).toEqual([true])
})

test('refresh with no target preserves current URL state when reloading a view', async ({
  worker,
}) => {
  const viewSearches: string[] = []
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      viewSearches.push(new URL(request.url).search)
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42?v[tab]=history&e[payments][page]=3&utm=email',
  })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.state).toBe('ready')

  await result.current.refresh()

  expect(viewSearches).toEqual([
    '?v[tab]=history&e[payments][page]=3',
    '?v[tab]=history&e[payments][page]=3',
  ])
})

test('refresh with a view address preserves current URL state when reloading that view', async ({
  worker,
}) => {
  const viewSearches: string[] = []
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      viewSearches.push(new URL(request.url).search)
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42?v[tab]=history&e[payments][page]=3&utm=email',
  })
  const { result } = await renderHook(
    () => ({
      invoice: useView({ resource: 'invoices', view: 'show', args: ['42'] }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.invoice.state).toBe('ready')

  await result.current.refresh({ resource: 'invoices', view: 'show', args: ['42'] })

  expect(viewSearches).toEqual([
    '?v[tab]=history&e[payments][page]=3',
    '?v[tab]=history&e[payments][page]=3',
  ])
})

test('refresh with zoneId preserves current URL state and x-backlit-embed-id', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const paymentsEmbed: EmbedNode = { kind: 'embed', id: 'payments', zone: paymentsZone }
  const zoneRequests: { search: string; embedId: string | null }[] = []
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      zoneRequests.push({
        search: new URL(request.url).search,
        embedId: request.headers.get('x-backlit-embed-id'),
      })
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42?v[tab]=history&e[payments][page]=3&utm=email',
  })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsEmbed),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zoneId: 'payments' })

  expect(zoneRequests).toEqual([{ search: '?e[payments][page]=3', embedId: 'payments' }])
})

test('refresh with zones address preserves current URL state and x-backlit-embed-id', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const paymentsEmbed: EmbedNode = { kind: 'embed', id: 'payments', zone: paymentsZone }
  const zoneRequests: { search: string; embedId: string | null }[] = []
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      zoneRequests.push({
        search: new URL(request.url).search,
        embedId: request.headers.get('x-backlit-embed-id'),
      })
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42?v[tab]=history&e[payments][page]=3&utm=email',
  })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsEmbed),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zones: [paymentsZone.address] })

  expect(zoneRequests).toEqual([{ search: '?e[payments][page]=3', embedId: 'payments' }])
})

test('calling useUrlState.set and refresh synchronously in one handler sends the newly written view state', async ({
  worker,
}) => {
  const viewSearches: string[] = []
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      viewSearches.push(new URL(request.url).search)
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Page() {
    const view = useView({ resource: 'invoices', view: 'show', args: ['42'] })
    const tab = useUrlState('tab')
    const refresh = useRefresh()
    return (
      <>
        <output aria-label="view-state">{view.state}</output>
        <button
          type="button"
          onClick={() => {
            tab.set('history')
            void refresh()
          }}
        >
          Update and refresh
        </button>
      </>
    )
  }

  const history = createHistoryTestRouter('/invoices/show/42')
  const { Provider } = createDataTestProvider({ router: history.router })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByLabelText('view-state')).toHaveTextContent('ready')

  await userEvent.click(page.getByRole('button', { name: 'Update and refresh' }))

  await expect.poll(() => viewSearches).toContain('?v[tab]=history')
  expect(viewSearches.slice(1).every((search) => search === '?v[tab]=history')).toBe(true)
})

test('calling useUrlState.set and refresh({ zoneId }) synchronously in one handler sends the newly written embed state', async ({
  worker,
}) => {
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: paymentsAddress,
      slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
    },
  }
  const zoneSearches: string[] = []
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      zoneSearches.push(new URL(request.url).search)
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: paymentsAddress,
              slots: { content: [{ kind: 'note', text: 'Paid $100' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Controls({ zoneId }: { zoneId: string }) {
    const pagination = useUrlState('page')
    const refresh = useRefresh()
    return (
      <button
        type="button"
        onClick={() => {
          pagination.set('4')
          void refresh({ zoneId })
        }}
      >
        Update and refresh zone
      </button>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Page() {
    const zone = useZone(paymentsEmbed)
    return (
      <ZoneScope id={zone.id} address={paymentsAddress} state={zone.state}>
        <Controls zoneId={zone.id} />
      </ZoneScope>
    )
  }

  const history = createHistoryTestRouter('/invoices/show/42')
  const { Provider } = createDataTestProvider({ router: history.router })
  await render(<Page />, { wrapper: Provider })

  await userEvent.click(page.getByRole('button', { name: 'Update and refresh zone' }))

  await expect.poll(() => zoneSearches).toContain('?e[payments][page]=4')
  expect(zoneSearches.every((search) => search === '?e[payments][page]=4')).toBe(true)
})

test('useRefresh outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useRefresh())

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
