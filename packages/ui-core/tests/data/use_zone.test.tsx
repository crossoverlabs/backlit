import type { EmbedNode, Slot, ZoneNode } from '@usebacklit/protocol'
import { http, HttpResponse } from 'msw'
import { expect, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render, renderHook } from 'vitest-browser-react'

import {
  createMemoryRouter,
  DataProvider,
  E_MISSING_URL_STATE_PROVIDER,
  RouterProvider,
  useRefresh,
  useRouter,
  useUrlState,
  useView,
  useViewAddress,
  useZone,
  ViewScope,
  ZoneScope,
} from '../../src/main.ts'
import {
  appManifest,
  BACKLIT_MEDIA_TYPE,
  errorResponse,
  refreshResponse,
  successResponse,
} from '../fixtures/responses.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { createHistoryTestRouter } from '../helpers/history_router.tsx'
import { test } from '../helpers/test.ts'

test('a zone shows the content that its parent sends inline, with no request of its own', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const paymentsEmbed: EmbedNode = { kind: 'embed', id: 'payments', zone: paymentsZone }
  const requestedPaths: string[] = []
  worker.use(
    http.get('/backlit/manifest', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.all('/backlit/*', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return new HttpResponse(null, { status: 404 })
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      payments: useZone(paymentsEmbed),
    }),
    { wrapper: Provider }
  )

  await expect.poll(() => result.current.view.state).toBe('ready')
  expect(result.current.payments.content).toEqual([{ kind: 'note', text: 'Paid $0' }])
  expect(result.current.payments.state).toBe('ready')
  expect(requestedPaths).toEqual(['/backlit/manifest', '/backlit/views/invoices/show/42'])
})

test('useZone returns the embed id from the EmbedNode across re-renders', async () => {
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
    },
  }
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result, rerender } = await renderHook(
    (node: EmbedNode = paymentsEmbed) => useZone(node),
    {
      initialProps: paymentsEmbed,
      wrapper: Provider,
    }
  )

  await rerender({
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: { content: [{ kind: 'note', text: 'Paid $10' }] as unknown as Slot },
    },
  })

  expect(result.current.id).toBe('payments')
})

test('two mounted embeds for the same ZoneNode expose their distinct embed ids', async () => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const firstEmbed: EmbedNode = { kind: 'embed', id: 'payments-left', zone: paymentsZone }
  const secondEmbed: EmbedNode = { kind: 'embed', id: 'payments-right', zone: paymentsZone }
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(
    () => ({
      first: useZone(firstEmbed),
      second: useZone(secondEmbed),
    }),
    { wrapper: Provider }
  )

  expect(result.current.first.id).toBe('payments-left')
  expect(result.current.second.id).toBe('payments-right')
})

test('a refresh of a zone requests "/backlit/zones/invoices/payments/42" with x-backlit-embed-id and no x-backlit-zone-id header', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const paymentsEmbed: EmbedNode = { kind: 'embed', id: 'payments', zone: paymentsZone }
  const receivedEmbedIdHeaders: (string | null)[] = []
  const receivedZoneIdHeaders: (string | null)[] = []
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      receivedEmbedIdHeaders.push(request.headers.get('x-backlit-embed-id'))
      receivedZoneIdHeaders.push(request.headers.get('x-backlit-zone-id'))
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
      payments: useZone(paymentsEmbed),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zoneId: result.current.payments.id })

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  expect(receivedEmbedIdHeaders).toEqual(['payments'])
  expect(receivedZoneIdHeaders).toEqual([null])
})

test('a refreshed zone gives the state "refreshing" with its old content while the view stays "ready"', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const paymentsEmbed: EmbedNode = { kind: 'embed', id: 'payments', zone: paymentsZone }
  const pendingPayments = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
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
      view: useView(useViewAddress()),
      payments: useZone(paymentsEmbed),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')

  void result.current.refresh({ zoneId: result.current.payments.id })

  await expect.poll(() => result.current.payments.state).toBe('refreshing')
  expect(result.current.payments.content).toEqual([{ kind: 'note', text: 'Paid $0' }])
  expect(result.current.view.state).toBe('ready')
})

test('a failed refresh of a zone gives the state "error", and the old content stays', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const paymentsEmbed: EmbedNode = { kind: 'embed', id: 'payments', zone: paymentsZone }
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
        { ...errorResponse, status: 500, message: 'The payments service is down' },
        { status: 500, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsEmbed),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zoneId: result.current.payments.id })

  await expect.poll(() => result.current.payments.state).toBe('error')
  expect(result.current.payments.error).toEqual({
    status: 500,
    message: 'The payments service is down',
  })
  expect(result.current.payments.content).toEqual([{ kind: 'note', text: 'Paid $0' }])
})

test('switching a mounted zone to a different address without a view refresh shows the new inline content', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const paymentsEmbed: EmbedNode = { kind: 'embed', id: 'panel', zone: paymentsZone }
  const billingEmbed: EmbedNode = {
    kind: 'embed',
    id: 'panel',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'billing', args: ['42'] },
      slots: { content: [{ kind: 'note', text: 'Billing summary' }] as unknown as Slot },
    },
  }
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $100' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result, rerender } = await renderHook(
    (node: EmbedNode = paymentsEmbed) => ({
      zone: useZone(node),
      refresh: useRefresh(),
    }),
    { initialProps: paymentsEmbed, wrapper: Provider }
  )
  await result.current.refresh({ zoneId: result.current.zone.id })
  await expect
    .poll(() => result.current.zone.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])

  await rerender(billingEmbed)

  expect(result.current.zone.content).toEqual([{ kind: 'note', text: 'Billing summary' }])
})

test('switching a mounted zone from args ["a/b"] to ["a", "b"] without a view refresh shows the new inline content', async ({
  worker,
}) => {
  const singleArgWithSlashZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['a/b'] },
    slots: { content: [{ kind: 'note', text: 'Single arg v1' }] as unknown as Slot },
  }
  const singleArgEmbed: EmbedNode = { kind: 'embed', id: 'payments', zone: singleArgWithSlashZone }
  const twoArgsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['a', 'b'] },
      slots: { content: [{ kind: 'note', text: 'Two args inline' }] as unknown as Slot },
    },
  }
  worker.use(
    http.get('/backlit/zones/invoices/payments/:id', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              ...singleArgWithSlashZone,
              slots: { content: [{ kind: 'note', text: 'Single arg v2' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result, rerender } = await renderHook(
    (node: EmbedNode = singleArgEmbed) => ({
      zone: useZone(node),
      refresh: useRefresh(),
    }),
    { initialProps: singleArgEmbed, wrapper: Provider }
  )
  await result.current.refresh({ zoneId: result.current.zone.id })
  await expect
    .poll(() => result.current.zone.content)
    .toEqual([{ kind: 'note', text: 'Single arg v2' }])

  await rerender(twoArgsEmbed)

  expect(result.current.zone.content).toEqual([{ kind: 'note', text: 'Two args inline' }])
})

test('switching a mounted zone between omitted args and args [] preserves its refreshed content', async ({
  worker,
}) => {
  const omittedArgsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'summary' },
    slots: { content: [{ kind: 'note', text: 'Summary v1' }] as unknown as Slot },
  }
  const omittedArgsEmbed: EmbedNode = { kind: 'embed', id: 'summary', zone: omittedArgsZone }
  const emptyArgsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'summary',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'summary', args: [] },
      slots: { content: [{ kind: 'note', text: 'Summary stale inline' }] as unknown as Slot },
    },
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
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/index' })
  const { result, rerender } = await renderHook(
    (node: EmbedNode = omittedArgsEmbed) => ({
      zone: useZone(node),
      refresh: useRefresh(),
    }),
    { initialProps: omittedArgsEmbed, wrapper: Provider }
  )
  await result.current.refresh({ zoneId: result.current.zone.id })
  await expect
    .poll(() => result.current.zone.content)
    .toEqual([{ kind: 'note', text: 'Summary v2' }])

  await rerender(emptyArgsEmbed)

  expect(result.current.zone.content).toEqual([{ kind: 'note', text: 'Summary v2' }])
})

test('a nested zone inside ZoneScope takes its new content from its parent refresh with no extra request', async ({
  worker,
}) => {
  type TestNode = EmbedNode | { kind: 'note'; text: string }
  const activityZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const activityEmbed: EmbedNode = {
    kind: 'embed',
    id: 'activity',
    zone: activityZone,
  }
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }, activityEmbed] as unknown as Slot },
  }
  let activityRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              ...paymentsZone,
              slots: {
                content: [
                  { kind: 'note', text: 'Paid $100' },
                  {
                    kind: 'embed',
                    id: 'activity',
                    zone: {
                      ...activityZone,
                      slots: { content: [{ kind: 'note', text: 'Activity from payments' }] },
                    },
                  },
                ],
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () => {
      activityRequestCount += 1
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ZoneTree({ node }: { node: EmbedNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.zone.address} state={zone.state}>
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'embed' ? (
            <ZoneTree key={child.id} node={child} />
          ) : (
            <p key={child.text}>{child.text}</p>
          )
        )}
      </ZoneScope>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <ZoneTree node={{ kind: 'embed', id: 'payments', zone: paymentsZone }} />
        <button type="button" onClick={() => void refresh({ zones: [activityZone.address] })}>
          Refresh activity
        </button>
        <button type="button" onClick={() => void refresh({ zones: [paymentsZone.address] })}>
          Refresh payments
        </button>
      </>
    )
  }

  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  await render(<Page />, { wrapper: Provider })
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect.element(page.getByText('Activity v2', { exact: true })).toBeVisible()
  expect(activityRequestCount).toBe(1)

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Activity from payments', { exact: true })).toBeVisible()
  expect(activityRequestCount).toBe(1)
})

test('refreshing a parent zone aborts its nested zone request without aborting a sibling zone', async ({
  worker,
}) => {
  type TestNode = EmbedNode | { kind: 'note'; text: string }
  const activityZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'embed', id: 'activity', zone: activityZone }] },
  }
  const summaryZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'summary', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Summary v1' }] as unknown as Slot },
  }
  const pendingActivity = Promise.withResolvers<undefined>()
  const pendingSummary = Promise.withResolvers<undefined>()
  const pendingPayments = Promise.withResolvers<undefined>()
  const activitySignals: (AbortSignal | null | undefined)[] = []
  const summarySignals: (AbortSignal | null | undefined)[] = []
  let activityRequestCount = 0
  let summaryRequestCount = 0
  let paymentsRequestCount = 0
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
    http.get('/backlit/zones/invoices/activity/42', async () => {
      activityRequestCount += 1
      await pendingActivity.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/summary/42', async () => {
      summaryRequestCount += 1
      await pendingSummary.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...summaryZone, slots: { content: [{ kind: 'note', text: 'Summary v2' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingActivity.resolve(undefined)
    pendingSummary.resolve(undefined)
    pendingPayments.resolve(undefined)
  })

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ZoneTree({ node }: { node: EmbedNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.zone.address} state={zone.state}>
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'embed' ? (
            <ZoneTree key={child.id} node={child} />
          ) : (
            <p key={child.text}>{child.text}</p>
          )
        )}
      </ZoneScope>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <ZoneTree node={{ kind: 'embed', id: 'payments', zone: paymentsZone }} />
        <ZoneTree node={{ kind: 'embed', id: 'summary', zone: summaryZone }} />
        <button
          type="button"
          onClick={() => void refresh({ zones: [activityZone.address, summaryZone.address] })}
        >
          Refresh children
        </button>
        <button type="button" onClick={() => void refresh({ zones: [paymentsZone.address] })}>
          Refresh payments
        </button>
      </>
    )
  }

  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: (input, init) => {
      if (input === '/backlit/zones/invoices/activity/42') {
        activitySignals.push(init?.signal)
      }
      if (input === '/backlit/zones/invoices/summary/42') {
        summarySignals.push(init?.signal)
      }
      return globalThis.fetch(input, init)
    },
  })
  await render(<Page />, { wrapper: Provider })
  await userEvent.click(page.getByRole('button', { name: 'Refresh children' }))
  await expect.poll(() => activityRequestCount).toBe(1)
  await expect.poll(() => summaryRequestCount).toBe(1)

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.poll(() => paymentsRequestCount).toBe(1)
  await expect.poll(() => activitySignals.map((signal) => signal?.aborted)).toEqual([true])
  expect(summarySignals.map((signal) => signal?.aborted)).toEqual([false])
})

test('refreshing one parent zone by zoneId resets only its own nested zone and leaves an identical sibling zone and its child untouched', async ({
  worker,
}) => {
  type TestNode = EmbedNode | { kind: 'note'; text: string }
  const activityZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Activity v1' }] as unknown as Slot },
  }
  const activityEmbed: EmbedNode = {
    kind: 'embed',
    id: 'activity',
    zone: activityZone,
  }
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }, activityEmbed] as unknown as Slot },
  }
  let paymentsRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () => {
      paymentsRequestCount += 1
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              ...paymentsZone,
              slots: {
                content: [
                  { kind: 'note', text: 'Paid $100' },
                  {
                    kind: 'embed',
                    id: 'activity',
                    zone: {
                      ...activityZone,
                      slots: { content: [{ kind: 'note', text: 'Activity from parent' }] },
                    },
                  },
                ],
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', text: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ChildZone({ node }: { node: EmbedNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.zone.address} state={zone.state}>
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'note' ? <p key={child.text}>{child.text}</p> : null
        )}
      </ZoneScope>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ParentCard({ label, node }: { label: string; node: EmbedNode }) {
    const zone = useZone(node)
    const refresh = useRefresh()
    return (
      <ZoneScope id={zone.id} address={node.zone.address} state={zone.state}>
        <section aria-label={label}>
          {(zone.content as unknown as TestNode[]).map((child) =>
            child.kind === 'embed' ? (
              <ChildZone key={child.id} node={child} />
            ) : (
              <p key={child.text}>{child.text}</p>
            )
          )}
          <button type="button" onClick={() => void refresh({ zoneId: zone.id })}>
            Refresh {label}
          </button>
        </section>
      </ZoneScope>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <ParentCard label="first" node={{ kind: 'embed', id: 'payments-1', zone: paymentsZone }} />
        <ParentCard label="second" node={{ kind: 'embed', id: 'payments-2', zone: paymentsZone }} />
        <button type="button" onClick={() => void refresh({ zones: [activityZone.address] })}>
          Refresh all activity
        </button>
      </>
    )
  }

  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  await render(<Page />, { wrapper: Provider })
  const firstRegion = page.getByRole('region', { name: 'first' })
  const secondRegion = page.getByRole('region', { name: 'second' })
  await userEvent.click(page.getByRole('button', { name: 'Refresh all activity' }))
  await expect.element(firstRegion.getByText('Activity v2', { exact: true })).toBeVisible()
  await expect.element(secondRegion.getByText('Activity v2', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh first' }))

  await expect.element(firstRegion.getByText('Paid $100', { exact: true })).toBeVisible()
  await expect.element(firstRegion.getByText('Activity from parent', { exact: true })).toBeVisible()
  await expect.element(secondRegion.getByText('Paid $0', { exact: true })).toBeVisible()
  await expect.element(secondRegion.getByText('Activity v2', { exact: true })).toBeVisible()
  expect(paymentsRequestCount).toBe(1)
})

test('a second refresh of the same zone aborts the first request', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const paymentsSignals: (AbortSignal | null | undefined)[] = []
  let paymentsRequestCount = 0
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
      payments: useZone({ kind: 'embed', id: 'payments', zone: paymentsZone }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  void result.current.refresh({ zoneId: result.current.payments.id })
  await expect.poll(() => paymentsRequestCount).toBe(1)

  void result.current.refresh({ zoneId: result.current.payments.id })
  await expect.poll(() => paymentsRequestCount).toBe(2)

  expect(paymentsSignals.map((signal) => signal?.aborted)).toEqual([true, false])
})

test('a second refresh of the same zone shows the second response', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const paymentsEmbed: EmbedNode = { kind: 'embed', id: 'payments', zone: paymentsZone }
  const pendingFirstRefresh = Promise.withResolvers<undefined>()
  const pendingSecondRefresh = Promise.withResolvers<undefined>()
  let requestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      requestCount += 1
      await pendingFirstRefresh.promise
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
    pendingFirstRefresh.resolve(undefined)
    pendingSecondRefresh.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsEmbed),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  void result.current.refresh({ zoneId: result.current.payments.id })
  await expect.poll(() => requestCount).toBe(1)
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async () => {
      requestCount += 1
      await pendingSecondRefresh.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...paymentsZone, slots: { content: [{ kind: 'note', text: 'Paid $200' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  void result.current.refresh({ zoneId: result.current.payments.id })
  await expect.poll(() => requestCount).toBe(2)
  pendingSecondRefresh.resolve(undefined)

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $200' }])
})

test('a refresh of the view aborts the running request of a zone', async ({ worker }) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const pendingPayments = Promise.withResolvers<undefined>()
  const paymentsSignals: (AbortSignal | null | undefined)[] = []
  let paymentsRequestCount = 0
  let viewRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () => {
      viewRequestCount += 1
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'embed', id: 'payments', zone: paymentsZone }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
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
      view: useView(useViewAddress()),
      payments: useZone({ kind: 'embed', id: 'payments', zone: paymentsZone }),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  void result.current.refresh({ zoneId: result.current.payments.id })
  await expect.poll(() => paymentsRequestCount).toBe(1)

  await result.current.refresh()

  await expect.poll(() => viewRequestCount).toBe(2)
  await expect.poll(() => paymentsSignals.map((signal) => signal?.aborted)).toEqual([true])
})

test('a refresh of the view resets a zone at the same slot index to the new inline content when its address stays the same', async ({
  worker,
}) => {
  type TestNode = EmbedNode | { kind: 'note'; text: string }
  let viewVersion = 1
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () => {
      const embed: EmbedNode = {
        kind: 'embed',
        id: 'payments',
        zone: {
          kind: 'zone',
          address: paymentsAddress,
          slots: {
            content: [
              { kind: 'note', text: viewVersion === 1 ? 'Paid $0' : 'Paid $250 from view' },
            ] as unknown as Slot,
          },
        },
      }
      return HttpResponse.json(
        { ...successResponse, content: [embed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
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
    )
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function SlotZone({ node }: { node: EmbedNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.zone.address} state={zone.state}>
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'note' ? <p key={child.text}>{child.text}</p> : null
        )}
      </ZoneScope>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Page() {
    const view = useView(useViewAddress())
    const refresh = useRefresh()
    return (
      <>
        {(view.content as unknown as TestNode[]).map((child) =>
          child.kind === 'embed' ? <SlotZone key={child.id} node={child} /> : null
        )}
        <button type="button" onClick={() => void refresh({ zones: [paymentsAddress] })}>
          Refresh zone
        </button>
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }

  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh zone' }))
  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()

  viewVersion = 2
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('Paid $250 from view', { exact: true })).toBeVisible()
})

test('a refresh of the view switches a zone at the same slot index to the new inline content when its address changes', async ({
  worker,
}) => {
  type TestNode = EmbedNode | { kind: 'note'; text: string }
  let viewVersion = 1
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () => {
      const embed: EmbedNode =
        viewVersion === 1
          ? {
              kind: 'embed',
              id: 'panel',
              zone: {
                kind: 'zone',
                address: paymentsAddress,
                slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
              },
            }
          : {
              kind: 'embed',
              id: 'panel',
              zone: {
                kind: 'zone',
                address: { resource: 'invoices', zone: 'billing', args: ['42'] },
                slots: { content: [{ kind: 'note', text: 'Billing summary' }] as unknown as Slot },
              },
            }
      return HttpResponse.json(
        { ...successResponse, content: [embed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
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
    )
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function SlotZone({ node }: { node: EmbedNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.zone.address} state={zone.state}>
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'note' ? <p key={child.text}>{child.text}</p> : null
        )}
      </ZoneScope>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Page() {
    const view = useView(useViewAddress())
    const refresh = useRefresh()
    return (
      <>
        {(view.content as unknown as TestNode[]).map((child) =>
          child.kind === 'embed' ? <SlotZone key={child.id} node={child} /> : null
        )}
        <button type="button" onClick={() => void refresh({ zones: [paymentsAddress] })}>
          Refresh zone
        </button>
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }

  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('Paid $0', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh zone' }))
  await expect.element(page.getByText('Paid $100', { exact: true })).toBeVisible()

  viewVersion = 2
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('Billing summary', { exact: true })).toBeVisible()
})

test('a refresh of a zone percent-encodes each arg in the path of its request', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['a/b'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const requestedPaths: string[] = []
  worker.use(
    http.get('/backlit/zones/invoices/payments/:id', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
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

  await result.current.refresh({ zoneId: result.current.payments.id })

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
  expect(requestedPaths).toEqual(['/backlit/zones/invoices/payments/a%2Fb'])
})

test.for([
  { description: 'a success response with no content', body: { ...successResponse } },
  { description: 'a refresh response', body: { ...refreshResponse } },
])(
  'a refresh of a zone that gives $description leaves the zone "ready" with no content',
  async ({ body }, { worker }) => {
    const paymentsZone: ZoneNode = {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
    }
    const paymentsEmbed: EmbedNode = { kind: 'embed', id: 'payments', zone: paymentsZone }
    worker.use(
      http.get('/backlit/zones/invoices/payments/42', () =>
        HttpResponse.json(body, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
      )
    )
    const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
    const { result } = await renderHook(
      () => ({
        payments: useZone(paymentsEmbed),
        refresh: useRefresh(),
      }),
      { wrapper: Provider }
    )

    await result.current.refresh({ zoneId: result.current.payments.id })

    await expect.poll(() => result.current.payments.content).toEqual([])
    expect(result.current.payments.state).toBe('ready')
  }
)

test('a refresh of a zone that gives a success response with no zone node leaves the zone "ready" with no content', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const paymentsEmbed: EmbedNode = { kind: 'embed', id: 'payments', zone: paymentsZone }
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Paid $100' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      payments: useZone(paymentsEmbed),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zoneId: result.current.payments.id })

  await expect.poll(() => result.current.payments.content).toEqual([])
  expect(result.current.payments.state).toBe('ready')
})

test('changing e[embedId] refetches only that embed with x-backlit-embed-id and e query while leaving sibling embeds and the view untouched', async ({
  worker,
}) => {
  type TestNode = EmbedNode | { kind: 'note'; text: string }
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const totalsAddress = { resource: 'invoices', zone: 'totals', args: ['42'] }
  const paymentsRequests: { search: string; embedId: string | null }[] = []
  let totalsRequestCount = 0
  let viewRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () => {
      viewRequestCount += 1
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'embed',
              id: 'payments',
              zone: {
                kind: 'zone',
                address: paymentsAddress,
                slots: { content: [{ kind: 'note', text: 'Payments p1' }] },
              },
            },
            {
              kind: 'embed',
              id: 'totals',
              zone: {
                kind: 'zone',
                address: totalsAddress,
                slots: { content: [{ kind: 'note', text: 'Totals USD' }] },
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      const search = new URL(request.url).search
      paymentsRequests.push({
        search,
        embedId: request.headers.get('x-backlit-embed-id'),
      })
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: paymentsAddress,
              slots: { content: [{ kind: 'note', text: 'Payments p2' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/totals/42', () => {
      totalsRequestCount += 1
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: totalsAddress,
              slots: { content: [{ kind: 'note', text: 'Totals refetched' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function PaymentsEmbedControls() {
    const pagination = useUrlState('page')
    return (
      <button type="button" onClick={() => pagination.set('2')}>
        Next payments page
      </button>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function SlotZone({ node }: { node: EmbedNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.zone.address} state={zone.state}>
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'note' ? <p key={child.text}>{child.text}</p> : null
        )}
        {node.id === 'payments' && <PaymentsEmbedControls />}
      </ZoneScope>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Page() {
    const view = useView(useViewAddress())
    return (
      <ViewScope state={view.state} requestEmbedStates={view.requestEmbedStates}>
        {(view.content as unknown as TestNode[]).map((child) =>
          child.kind === 'embed' ? <SlotZone key={child.id} node={child} /> : null
        )}
      </ViewScope>
    )
  }

  const history = createHistoryTestRouter(
    '/invoices/show/42?v[tab]=overview&e[totals][currency]=USD&utm=email'
  )
  const { Provider } = createDataTestProvider({ router: history.router })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('Payments p1', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Totals USD', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Next payments page' }))

  await expect.element(page.getByText('Payments p2', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Totals USD', { exact: true })).toBeVisible()
  expect(viewRequestCount).toBe(1)
  expect(totalsRequestCount).toBe(0)
  expect(paymentsRequests).toEqual([
    { search: '?e[totals][currency]=USD&e[payments][page]=2', embedId: 'payments' },
  ])
})

test('after a view refresh at e[payments][page]=2, browser Back to empty state fetches fresh page 1 instead of serving stale inline page 2', async ({
  worker,
}) => {
  type TestNode = EmbedNode | { kind: 'note'; text: string }
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const zoneRequests: string[] = []
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      const search = new URL(request.url).search
      const isPage2 = search.includes('e[payments][page]=2')
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'embed',
              id: 'payments',
              zone: {
                kind: 'zone',
                address: paymentsAddress,
                slots: {
                  content: [{ kind: 'note', text: isPage2 ? 'View inline p2' : 'View inline p1' }],
                },
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      const search = new URL(request.url).search
      zoneRequests.push(search)
      const isPage2 = search.includes('e[payments][page]=2')
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: paymentsAddress,
              slots: {
                content: [{ kind: 'note', text: isPage2 ? 'Zone fetched p2' : 'Zone fetched p1' }],
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function PaymentsControls() {
    const pagination = useUrlState('page')
    return (
      <button type="button" onClick={() => pagination.set('2')}>
        Go to page 2
      </button>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function SlotZone({ node }: { node: EmbedNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.zone.address} state={zone.state}>
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'note' ? <p key={child.text}>{child.text}</p> : null
        )}
        <PaymentsControls />
      </ZoneScope>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Page() {
    const view = useView(useViewAddress())
    const refresh = useRefresh()
    return (
      <ViewScope state={view.state} requestEmbedStates={view.requestEmbedStates}>
        {(view.content as unknown as TestNode[]).map((child) =>
          child.kind === 'embed' ? <SlotZone key={child.id} node={child} /> : null
        )}
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </ViewScope>
    )
  }

  const history = createHistoryTestRouter('/invoices/show/42')
  const { Provider } = createDataTestProvider({ router: history.router })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('View inline p1', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Go to page 2' }))
  await expect.element(page.getByText('Zone fetched p2', { exact: true })).toBeVisible()

  // Refresh the view while at page 2: inline content is now p2 and old zone cache is cleared.
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  await expect.element(page.getByText('View inline p2', { exact: true })).toBeVisible()

  // Browser Back returns to empty embed state: must fetch fresh p1, never serve stale inline p2.
  history.back()

  await expect.element(page.getByText('Zone fetched p1', { exact: true })).toBeVisible()
  expect(zoneRequests).toEqual(['?e[payments][page]=2', ''])
})

test('after a view refresh with an embed nested inside a container block slot, browser Back fetches fresh page 1 instead of serving stale inline page 2', async ({
  worker,
}) => {
  type ContainerNode = { kind: 'section'; slots: { body: TestNode[] } }
  type TestNode = EmbedNode | ContainerNode | { kind: 'note'; text: string }
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const zoneRequests: string[] = []
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      const search = new URL(request.url).search
      const isPage2 = search.includes('e[payments][page]=2')
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'section',
              slots: {
                body: [
                  {
                    kind: 'embed',
                    id: 'payments',
                    zone: {
                      kind: 'zone',
                      address: paymentsAddress,
                      slots: {
                        content: [
                          {
                            kind: 'note',
                            text: isPage2 ? 'Container inline p2' : 'Container inline p1',
                          },
                        ],
                      },
                    },
                  },
                ],
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      const search = new URL(request.url).search
      zoneRequests.push(search)
      const isPage2 = search.includes('e[payments][page]=2')
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: paymentsAddress,
              slots: {
                content: [{ kind: 'note', text: isPage2 ? 'Zone fetched p2' : 'Zone fetched p1' }],
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function PaymentsControls() {
    const pagination = useUrlState('page')
    return (
      <button type="button" onClick={() => pagination.set('2')}>
        Go to page 2
      </button>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function SlotZone({ node }: { node: EmbedNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.zone.address} state={zone.state}>
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'note' ? <p key={child.text}>{child.text}</p> : null
        )}
        <PaymentsControls />
      </ZoneScope>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function RenderNodes({ nodes }: { nodes: TestNode[] }) {
    return (
      <>
        {nodes.map((child) => {
          if (child.kind === 'embed') {
            return <SlotZone key={child.id} node={child} />
          }
          if (child.kind === 'section') {
            return <RenderNodes key="section" nodes={child.slots.body} />
          }
          return <p key={child.text}>{child.text}</p>
        })}
      </>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Page() {
    const view = useView(useViewAddress())
    const refresh = useRefresh()
    return (
      <ViewScope state={view.state} requestEmbedStates={view.requestEmbedStates}>
        <RenderNodes nodes={view.content as unknown as TestNode[]} />
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </ViewScope>
    )
  }

  const history = createHistoryTestRouter('/invoices/show/42')
  const { Provider } = createDataTestProvider({ router: history.router })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('Container inline p1', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Go to page 2' }))
  await expect.element(page.getByText('Zone fetched p2', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  await expect.element(page.getByText('Container inline p2', { exact: true })).toBeVisible()

  history.back()

  await expect.element(page.getByText('Zone fetched p1', { exact: true })).toBeVisible()
  expect(zoneRequests).toEqual(['?e[payments][page]=2', ''])
})

test('after refreshing a parent zone while a nested embed is at page 2, browser Back fetches fresh child page 1 instead of serving stale inline page 2', async ({
  worker,
}) => {
  type TestNode = EmbedNode | { kind: 'note'; text: string }
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const activityAddress = { resource: 'invoices', zone: 'activity', args: ['42'] }
  const initialPaymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: paymentsAddress,
      slots: {
        content: [
          {
            kind: 'embed',
            id: 'activity',
            zone: {
              kind: 'zone',
              address: activityAddress,
              slots: {
                content: [{ kind: 'note', text: 'Activity p1 initial' }] as unknown as Slot,
              },
            },
          },
        ],
      },
    },
  }
  const activityRequests: string[] = []
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      const search = new URL(request.url).search
      const isActivityPage2 = search.includes('e[activity][page]=2')
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: paymentsAddress,
              slots: {
                content: [
                  {
                    kind: 'embed',
                    id: 'activity',
                    zone: {
                      kind: 'zone',
                      address: activityAddress,
                      slots: {
                        content: [
                          {
                            kind: 'note',
                            text: isActivityPage2
                              ? 'Activity p2 from parent'
                              : 'Activity p1 from parent',
                          },
                        ],
                      },
                    },
                  },
                ],
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', ({ request }) => {
      const search = new URL(request.url).search
      activityRequests.push(search)
      const isActivityPage2 = search.includes('e[activity][page]=2')
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: activityAddress,
              slots: {
                content: [
                  {
                    kind: 'note',
                    text: isActivityPage2 ? 'Activity p2 fetched' : 'Activity p1 fetched',
                  },
                ],
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ActivityControls() {
    const pagination = useUrlState('page')
    return (
      <button type="button" onClick={() => pagination.set('2')}>
        Activity page 2
      </button>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ZoneTree({ node }: { node: EmbedNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope
        id={zone.id}
        address={node.zone.address}
        state={zone.state}
        requestEmbedStates={zone.requestEmbedStates}
      >
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'embed' ? (
            <ZoneTree key={child.id} node={child} />
          ) : (
            <p key={child.text}>{child.text}</p>
          )
        )}
        {node.id === 'activity' && <ActivityControls />}
      </ZoneScope>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <ZoneTree node={initialPaymentsEmbed} />
        <button type="button" onClick={() => void refresh({ zoneId: 'payments' })}>
          Refresh payments
        </button>
      </>
    )
  }

  const history = createHistoryTestRouter('/invoices/show/42')
  const { Provider } = createDataTestProvider({ router: history.router })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('Activity p1 initial', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Activity page 2' }))
  await expect.element(page.getByText('Activity p2 fetched', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect.element(page.getByText('Activity p2 from parent', { exact: true })).toBeVisible()

  history.back()

  await expect.element(page.getByText('Activity p1 fetched', { exact: true })).toBeVisible()
  expect(activityRequests).toEqual(['?e[activity][page]=2', ''])
})

test('while an e[embedId] state transition is pending, useZone keeps the previous page content visible with state "refreshing"', async ({
  worker,
}) => {
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: paymentsAddress,
      slots: { content: [{ kind: 'note', text: 'Page 1 inline' }] as unknown as Slot },
    },
  }
  const pendingPage3 = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', async ({ request }) => {
      const search = new URL(request.url).search
      if (search.includes('e[payments][page]=3')) {
        await pendingPage3.promise
        return HttpResponse.json(
          {
            ...successResponse,
            content: [
              {
                kind: 'zone',
                address: paymentsAddress,
                slots: { content: [{ kind: 'note', text: 'Page 3 fetched' }] },
              },
            ],
          },
          { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
        )
      }
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: paymentsAddress,
              slots: { content: [{ kind: 'note', text: 'Page 2 fetched' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingPage3.resolve(undefined)
  })

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Controls() {
    const pagination = useUrlState('page')
    return (
      <>
        <button type="button" onClick={() => pagination.set('2')}>
          Page 2
        </button>
        <button type="button" onClick={() => pagination.set('3')}>
          Page 3
        </button>
      </>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function PaymentsCard() {
    const zone = useZone(paymentsEmbed)
    return (
      <ZoneScope id={zone.id} address={paymentsAddress} state={zone.state}>
        <Controls />
        <output aria-label="payments-state">{zone.state}</output>
        <output aria-label="payments-content">
          {((zone.content as unknown as { text: string }[])[0] ?? { text: '' }).text}
        </output>
      </ZoneScope>
    )
  }

  const history = createHistoryTestRouter('/invoices/show/42')
  const { Provider } = createDataTestProvider({ router: history.router })
  await render(<PaymentsCard />, { wrapper: Provider })
  await userEvent.click(page.getByRole('button', { name: 'Page 2' }))
  await expect.element(page.getByLabelText('payments-content')).toHaveTextContent('Page 2 fetched')

  await userEvent.click(page.getByRole('button', { name: 'Page 3' }))

  await expect.element(page.getByLabelText('payments-state')).toHaveTextContent('refreshing')
  await expect.element(page.getByLabelText('payments-content')).toHaveTextContent('Page 2 fetched')
})

test('useZone does not refetch when v state or foreign query parameters change', async ({
  worker,
}) => {
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: paymentsAddress,
      slots: { content: [{ kind: 'note', text: 'Page 1 inline' }] as unknown as Slot },
    },
  }
  let zoneRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () => {
      zoneRequestCount += 1
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: paymentsAddress,
              slots: { content: [{ kind: 'note', text: 'Refetched' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const history = createHistoryTestRouter('/invoices/show/42?e[payments][page]=1')
  const { Provider } = createDataTestProvider({ router: history.router })
  const { result, act } = await renderHook(
    () => ({
      zone: useZone(paymentsEmbed),
      location: useRouter().useLocation(),
      navigate: useRouter().useNavigate(),
    }),
    {
      wrapper: ({ children }) => (
        <Provider>
          <ViewScope state="ready" requestEmbedStates={{ payments: { page: '1' } }}>
            {children}
          </ViewScope>
        </Provider>
      ),
    }
  )

  await act(() => {
    result.current.navigate('/invoices/show/42?v[tab]=history&utm=email&e[payments][page]=1')
  })

  expect(result.current.location.search).toBe('?v[tab]=history&utm=email&e[payments][page]=1')
  expect(result.current.zone.state).toBe('ready')
  expect(zoneRequestCount).toBe(0)
  expect(result.current.zone.content).toEqual([{ kind: 'note', text: 'Page 1 inline' }])
})

test('useZone does not refetch when top-level and nested e[embedId] keys appear in a different order', async ({
  worker,
}) => {
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: paymentsAddress,
      slots: { content: [{ kind: 'note', text: 'Filtered inline' }] as unknown as Slot },
    },
  }
  let zoneRequestCount = 0
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', () => {
      zoneRequestCount += 1
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: paymentsAddress,
              slots: { content: [{ kind: 'note', text: 'Refetched' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const history = createHistoryTestRouter(
    '/invoices/show/42?e[payments][sort]=asc&e[payments][filter][currency]=USD&e[payments][filter][region]=US'
  )
  const { Provider } = createDataTestProvider({ router: history.router })
  const { result, act } = await renderHook(
    () => ({
      zone: useZone(paymentsEmbed),
      location: useRouter().useLocation(),
      navigate: useRouter().useNavigate(),
    }),
    {
      wrapper: ({ children }) => (
        <Provider>
          <ViewScope
            state="ready"
            requestEmbedStates={{
              payments: { sort: 'asc', filter: { currency: 'USD', region: 'US' } },
            }}
          >
            {children}
          </ViewScope>
        </Provider>
      ),
    }
  )

  await act(() => {
    result.current.navigate(
      '/invoices/show/42?e[payments][filter][region]=US&e[payments][filter][currency]=USD&e[payments][sort]=asc'
    )
  })

  expect(result.current.location.search).toBe(
    '?e[payments][filter][region]=US&e[payments][filter][currency]=USD&e[payments][sort]=asc'
  )
  expect(result.current.zone.state).toBe('ready')
  expect(zoneRequestCount).toBe(0)
  expect(result.current.zone.content).toEqual([{ kind: 'note', text: 'Filtered inline' }])
})

test('after a view refresh with an embed nested inside another embed, browser Back fetches fresh child page 1 instead of serving stale inline page 2', async ({
  worker,
}) => {
  type TestNode = EmbedNode | { kind: 'note'; text: string }
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const activityAddress = { resource: 'invoices', zone: 'activity', args: ['42'] }
  const activityRequests: string[] = []
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      const isActivityPage2 = new URL(request.url).search.includes('e[activity][page]=2')
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'embed',
              id: 'payments',
              zone: {
                kind: 'zone',
                address: paymentsAddress,
                slots: {
                  content: [
                    {
                      kind: 'embed',
                      id: 'activity',
                      zone: {
                        kind: 'zone',
                        address: activityAddress,
                        slots: {
                          content: [
                            {
                              kind: 'note',
                              text: isActivityPage2
                                ? 'Nested view inline p2'
                                : 'Nested view inline p1',
                            },
                          ],
                        },
                      },
                    },
                  ],
                },
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', ({ request }) => {
      const search = new URL(request.url).search
      activityRequests.push(search)
      const isActivityPage2 = search.includes('e[activity][page]=2')
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: activityAddress,
              slots: {
                content: [
                  {
                    kind: 'note',
                    text: isActivityPage2 ? 'Activity p2 fetched' : 'Activity p1 fetched',
                  },
                ],
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ActivityControls() {
    const pagination = useUrlState('page')
    return (
      <button type="button" onClick={() => pagination.set('2')}>
        Activity page 2
      </button>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ZoneTree({ node }: { node: EmbedNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope
        id={zone.id}
        address={node.zone.address}
        state={zone.state}
        requestEmbedStates={zone.requestEmbedStates}
      >
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'embed' ? (
            <ZoneTree key={child.id} node={child} />
          ) : (
            <p key={child.text}>{child.text}</p>
          )
        )}
        {node.id === 'activity' && <ActivityControls />}
      </ZoneScope>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Page() {
    const view = useView(useViewAddress())
    const refresh = useRefresh()
    return (
      <ViewScope state={view.state} requestEmbedStates={view.requestEmbedStates}>
        {(view.content as unknown as TestNode[]).map((child) =>
          child.kind === 'embed' ? <ZoneTree key={child.id} node={child} /> : null
        )}
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </ViewScope>
    )
  }

  const history = createHistoryTestRouter('/invoices/show/42')
  const { Provider } = createDataTestProvider({ router: history.router })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('Nested view inline p1', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Activity page 2' }))
  await expect.element(page.getByText('Activity p2 fetched', { exact: true })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  await expect.element(page.getByText('Nested view inline p2', { exact: true })).toBeVisible()

  history.back()

  await expect.element(page.getByText('Activity p1 fetched', { exact: true })).toBeVisible()
  expect(activityRequests).toEqual(['?e[activity][page]=2', ''])
})

test('browser Back restores cached embed content without refetching', async ({ worker }) => {
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: paymentsAddress,
      slots: { content: [{ kind: 'note', text: 'Page 1 inline' }] as unknown as Slot },
    },
  }
  const zoneRequests: string[] = []
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      zoneRequests.push(new URL(request.url).search)
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: paymentsAddress,
              slots: { content: [{ kind: 'note', text: 'Page 2 fetched' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Controls() {
    const pagination = useUrlState('page')
    return (
      <button type="button" onClick={() => pagination.set('2')}>
        Page 2
      </button>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function PaymentsCard() {
    const zone = useZone(paymentsEmbed)
    return (
      <ZoneScope id={zone.id} address={paymentsAddress} state={zone.state}>
        <Controls />
        <output aria-label="payments-content">
          {((zone.content as unknown as { text: string }[])[0] ?? { text: '' }).text}
        </output>
      </ZoneScope>
    )
  }

  const history = createHistoryTestRouter('/invoices/show/42')
  const { Provider } = createDataTestProvider({ router: history.router })
  await render(<PaymentsCard />, { wrapper: Provider })
  await userEvent.click(page.getByRole('button', { name: 'Page 2' }))
  await expect.element(page.getByLabelText('payments-content')).toHaveTextContent('Page 2 fetched')

  history.back()

  await expect.element(page.getByLabelText('payments-content')).toHaveTextContent('Page 1 inline')
  expect(zoneRequests).toEqual(['?e[payments][page]=2'])
})

test('browser Forward restores cached embed content without refetching', async ({ worker }) => {
  const paymentsAddress = { resource: 'invoices', zone: 'payments', args: ['42'] }
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: paymentsAddress,
      slots: { content: [{ kind: 'note', text: 'Page 1 inline' }] as unknown as Slot },
    },
  }
  const zoneRequests: string[] = []
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      zoneRequests.push(new URL(request.url).search)
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: paymentsAddress,
              slots: { content: [{ kind: 'note', text: 'Page 2 fetched' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Controls() {
    const pagination = useUrlState('page')
    return (
      <button type="button" onClick={() => pagination.set('2')}>
        Page 2
      </button>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function PaymentsCard() {
    const zone = useZone(paymentsEmbed)
    return (
      <ZoneScope id={zone.id} address={paymentsAddress} state={zone.state}>
        <Controls />
        <output aria-label="payments-content">
          {((zone.content as unknown as { text: string }[])[0] ?? { text: '' }).text}
        </output>
      </ZoneScope>
    )
  }

  const history = createHistoryTestRouter('/invoices/show/42')
  const { Provider } = createDataTestProvider({ router: history.router })
  await render(<PaymentsCard />, { wrapper: Provider })
  await userEvent.click(page.getByRole('button', { name: 'Page 2' }))
  await expect.element(page.getByLabelText('payments-content')).toHaveTextContent('Page 2 fetched')
  history.back()
  await expect.element(page.getByLabelText('payments-content')).toHaveTextContent('Page 1 inline')

  history.forward()

  await expect.element(page.getByLabelText('payments-content')).toHaveTextContent('Page 2 fetched')
  expect(zoneRequests).toEqual(['?e[payments][page]=2'])
})

test('useZone outside UrlStateProvider throws E_MISSING_URL_STATE_PROVIDER', async () => {
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: { content: [] },
    },
  }
  const router = createMemoryRouter('/invoices/show/42')

  const rendering = renderHook(() => useZone(paymentsEmbed), {
    wrapper: ({ children }) => (
      <RouterProvider router={router}>
        <DataProvider endpoint="/backlit" fetch={globalThis.fetch}>
          {children}
        </DataProvider>
      </RouterProvider>
    ),
  })

  await expect(rendering).rejects.toThrow(E_MISSING_URL_STATE_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_URL_STATE_PROVIDER' })
})
