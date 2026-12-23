import type { EmbedNode, Slot, ZoneNode } from '@usebacklit/protocol'
import { http, HttpResponse } from 'msw'
import { expect, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render, renderHook } from 'vitest-browser-react'

import { useRefresh, useView, useViewAddress, useZone, ZoneScope } from '../../src/main.ts'
import {
  appManifest,
  BACKLIT_MEDIA_TYPE,
  errorResponse,
  refreshResponse,
  successResponse,
} from '../fixtures/responses.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { test } from '../helpers/test.ts'

test('a zone shows the content that its parent sends inline, with no request of its own', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const requestedPaths: string[] = []
  worker.use(
    http.get('/backlit/manifest', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'embed', id: 'payments', zone: paymentsZone }] },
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
      payments: useZone(paymentsZone),
    }),
    { wrapper: Provider }
  )

  await expect.poll(() => result.current.view.state).toBe('ready')
  expect(result.current.payments.content).toEqual([{ kind: 'note', text: 'Paid $0' }])
  expect(result.current.payments.state).toBe('ready')
  expect(requestedPaths).toEqual(['/backlit/manifest', '/backlit/views/invoices/show/42'])
})

test('useZone returns a stable client instance id across re-renders', async () => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result, rerender } = await renderHook((node: ZoneNode = paymentsZone) => useZone(node), {
    initialProps: paymentsZone,
    wrapper: Provider,
  })
  const initialId = result.current.id

  await rerender({
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $10' }] as unknown as Slot },
  })

  expect(initialId.length).toBeGreaterThan(0)
  expect(result.current.id).toBe(initialId)
})

test('two mounted zones for the same ZoneNode receive distinct client instance ids', async () => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(
    () => ({
      first: useZone(paymentsZone),
      second: useZone(paymentsZone),
    }),
    { wrapper: Provider }
  )

  expect(result.current.first.id).not.toBe(result.current.second.id)
})

test('a refresh of a zone requests "/backlit/zones/invoices/payments/42" with no x-backlit-zone-id header', async ({
  worker,
}) => {
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Paid $0' }] as unknown as Slot },
  }
  const receivedZoneIdHeaders: (string | null)[] = []
  worker.use(
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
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
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zoneId: result.current.payments.id })

  await expect
    .poll(() => result.current.payments.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])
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
  const pendingPayments = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'embed', id: 'payments', zone: paymentsZone }] },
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
      payments: useZone(paymentsZone),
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
      payments: useZone(paymentsZone),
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
  const billingZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'billing', args: ['42'] },
    slots: { content: [{ kind: 'note', text: 'Billing summary' }] as unknown as Slot },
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
    (node: ZoneNode = paymentsZone) => ({
      zone: useZone(node),
      refresh: useRefresh(),
    }),
    { initialProps: paymentsZone, wrapper: Provider }
  )
  await result.current.refresh({ zoneId: result.current.zone.id })
  await expect
    .poll(() => result.current.zone.content)
    .toEqual([{ kind: 'note', text: 'Paid $100' }])

  await rerender(billingZone)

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
  const twoArgsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['a', 'b'] },
    slots: { content: [{ kind: 'note', text: 'Two args inline' }] as unknown as Slot },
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
    (node: ZoneNode = singleArgWithSlashZone) => ({
      zone: useZone(node),
      refresh: useRefresh(),
    }),
    { initialProps: singleArgWithSlashZone, wrapper: Provider }
  )
  await result.current.refresh({ zoneId: result.current.zone.id })
  await expect
    .poll(() => result.current.zone.content)
    .toEqual([{ kind: 'note', text: 'Single arg v2' }])

  await rerender(twoArgsZone)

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
  const emptyArgsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'summary', args: [] },
    slots: { content: [{ kind: 'note', text: 'Summary stale inline' }] as unknown as Slot },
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
    (node: ZoneNode = omittedArgsZone) => ({
      zone: useZone(node),
      refresh: useRefresh(),
    }),
    { initialProps: omittedArgsZone, wrapper: Provider }
  )
  await result.current.refresh({ zoneId: result.current.zone.id })
  await expect
    .poll(() => result.current.zone.content)
    .toEqual([{ kind: 'note', text: 'Summary v2' }])

  await rerender(emptyArgsZone)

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
  function ZoneTree({ node }: { node: ZoneNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.address} state={zone.state}>
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'embed' ? (
            <ZoneTree key={child.id} node={child.zone} />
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
        <ZoneTree node={paymentsZone} />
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
  function ZoneTree({ node }: { node: ZoneNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.address} state={zone.state}>
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'embed' ? (
            <ZoneTree key={child.id} node={child.zone} />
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
        <ZoneTree node={paymentsZone} />
        <ZoneTree node={summaryZone} />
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
  function ChildZone({ node }: { node: ZoneNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.address} state={zone.state}>
        {(zone.content as unknown as TestNode[]).map((child) =>
          child.kind === 'note' ? <p key={child.text}>{child.text}</p> : null
        )}
      </ZoneScope>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ParentCard({ label, node }: { label: string; node: ZoneNode }) {
    const zone = useZone(node)
    const refresh = useRefresh()
    return (
      <ZoneScope id={zone.id} address={node.address} state={zone.state}>
        <section aria-label={label}>
          {(zone.content as unknown as TestNode[]).map((child) =>
            child.kind === 'embed' ? (
              <ChildZone key={child.id} node={child.zone} />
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
        <ParentCard label="first" node={paymentsZone} />
        <ParentCard label="second" node={paymentsZone} />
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
      payments: useZone(paymentsZone),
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
      payments: useZone(paymentsZone),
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
      payments: useZone(paymentsZone),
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
  function SlotZone({ node }: { node: ZoneNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.address} state={zone.state}>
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
          child.kind === 'embed' ? <SlotZone key={child.id} node={child.zone} /> : null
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
  function SlotZone({ node }: { node: ZoneNode }) {
    const zone = useZone(node)
    return (
      <ZoneScope id={zone.id} address={node.address} state={zone.state}>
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
          child.kind === 'embed' ? <SlotZone key={child.id} node={child.zone} /> : null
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
      payments: useZone(paymentsZone),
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
    worker.use(
      http.get('/backlit/zones/invoices/payments/42', () =>
        HttpResponse.json(body, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
      )
    )
    const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
    const { result } = await renderHook(
      () => ({
        payments: useZone(paymentsZone),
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
      payments: useZone(paymentsZone),
      refresh: useRefresh(),
    }),
    { wrapper: Provider }
  )

  await result.current.refresh({ zoneId: result.current.payments.id })

  await expect.poll(() => result.current.payments.content).toEqual([])
  expect(result.current.payments.state).toBe('ready')
})
