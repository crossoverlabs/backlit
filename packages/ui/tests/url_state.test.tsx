import type { EmbedNode } from '@usebacklit/protocol'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import { expect } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { BacklitView, useCurrentZone, useRefresh, useRouter, useUrlState } from '../src/main.ts'
import { TanStackAppFactory } from './factories/tanstack_app_factory.tsx'
import { appManifest, BACKLIT_MEDIA_TYPE, successResponse } from './fixtures/responses.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'
import type {} from './helpers/blocks.ts'
import { elementByZone } from './helpers/slots.ts'
import { test } from './helpers/test.ts'

test('updating view state via useUrlState refetches only the view, omits foreign params from API calls, and keeps foreign params in the URL', async ({
  worker,
}) => {
  const viewRequests: string[] = []
  const zoneRequests: string[] = []
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/index', ({ request }) => {
      const url = new URL(request.url)
      viewRequests.push(decodeURIComponent(url.search))
      const currentPage = url.searchParams.get('v[page]') ?? '1'
      const paymentsEmbed: EmbedNode = {
        kind: 'embed',
        id: 'payments',
        zone: {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'payments', args: ['42'] },
          slots: { content: [{ kind: 'note', title: `Payments for page ${currentPage}` }] },
        },
      }
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ kind: 'note', title: `Invoices page ${currentPage}` }, paymentsEmbed],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      zoneRequests.push(request.url)
      return HttpResponse.json(
        { ...successResponse, content: [] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  function Page() {
    const { useLocation } = useRouter()
    const { pathname, search } = useLocation()
    const pagination = useUrlState('page')
    return (
      <>
        <button type="button" onClick={() => pagination.set('2')}>
          Next page
        </button>
        <output>
          {pathname}
          {search}
        </output>
        <BacklitView />
      </>
    )
  }

  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/index?tab=billing&v[page]=1',
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoices page 1' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Next page' }))

  await expect.element(page.getByRole('heading', { name: 'Invoices page 2' })).toBeVisible()
  await expect
    .element(page.getByText('/invoices/index?tab=billing&v[page]=2', { exact: true }))
    .toBeVisible()
  expect(viewRequests).toEqual(['?v[page]=1', '?v[page]=2'])
  expect(zoneRequests).toEqual([])
  await manifestRequested.promise
})

test('updating embed state via useUrlState refetches only that embed with x-backlit-embed-id and e[...], leaving the view untouched', async ({
  worker,
}) => {
  const viewRequests: string[] = []
  const zoneRequests: { search: string; embedId: string | null }[] = []
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      viewRequests.push(decodeURIComponent(new URL(request.url).search))
      const paymentsEmbed: EmbedNode = {
        kind: 'embed',
        id: 'payments',
        zone: {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'payments', args: ['42'] },
          slots: { content: [{ kind: 'note', title: 'Payments page 1' }] },
        },
      }
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ kind: 'note', title: 'Invoice 42' }, paymentsEmbed],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      const url = new URL(request.url)
      zoneRequests.push({
        search: decodeURIComponent(url.search),
        embedId: request.headers.get('x-backlit-embed-id'),
      })
      const currentPage = url.searchParams.get('e[payments][page]') ?? '1'
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'payments', args: ['42'] },
              slots: { content: [{ kind: 'note', title: `Payments page ${currentPage}` }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  function StatefulNote({ node }: { node: { kind: 'note'; title: string } }) {
    const currentZone = useCurrentZone()
    const pagination = useUrlState('page')
    return (
      <div>
        <h2>{node.title}</h2>
        {currentZone !== null && (
          <button type="button" onClick={() => pagination.set('2')}>
            Next payments page
          </button>
        )}
      </div>
    )
  }

  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: StatefulNote },
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Payments page 1' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Next payments page' }))

  await expect.element(page.getByRole('heading', { name: 'Payments page 2' })).toBeVisible()
  expect(viewRequests).toEqual([''])
  expect(zoneRequests).toEqual([{ search: '?e[payments][page]=2', embedId: 'payments' }])
  await manifestRequested.promise
})

test('updating one embed URL state keeps a sibling embed DOM node, unsaved text, and focus untouched', async ({
  worker,
}) => {
  const activityRequests: string[] = []
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () => {
      const paymentsEmbed: EmbedNode = {
        kind: 'embed',
        id: 'payments',
        zone: {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'payments', args: ['42'] },
          slots: { content: [{ kind: 'note', title: 'Payments page 1' }] },
        },
      }
      const activityEmbed: EmbedNode = {
        kind: 'embed',
        id: 'activity',
        zone: {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'activity', args: ['42'] },
          slots: { content: [{ kind: 'editor', label: 'Activity note', initialValue: 'Draft' }] },
        },
      }
      return HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed, activityEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      const currentPage = new URL(request.url).searchParams.get('e[payments][page]') ?? '1'
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'payments', args: ['42'] },
              slots: { content: [{ kind: 'note', title: `Payments page ${currentPage}` }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', ({ request }) => {
      activityRequests.push(request.url)
      return HttpResponse.json(
        { ...successResponse, content: [] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  function PaymentsBlock({ node }: { node: { kind: 'note'; title: string } }) {
    const pagination = useUrlState('page')
    return (
      <div>
        <h2>{node.title}</h2>
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => pagination.set('2')}
        >
          Payments page 2
        </button>
      </div>
    )
  }

  function EditorBlock({
    node,
  }: {
    node: { kind: 'editor'; label: string; initialValue: string }
  }) {
    const [text, setText] = useState(node.initialValue)
    return (
      <label>
        {node.label}
        <input type="text" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
    )
  }

  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: PaymentsBlock, editor: EditorBlock },
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Payments page 1' })).toBeVisible()
  const activityZoneBefore = elementByZone('invoices.activity')
  const activityInput = page.getByLabelText('Activity note')
  const activityInputBefore = activityInput.element()
  await userEvent.click(activityInput)
  await userEvent.type(activityInput, ' unsaved')
  await expect.element(activityInput).toHaveValue('Draft unsaved')
  await expect.element(activityInput).toHaveFocus()

  await userEvent.click(page.getByRole('button', { name: 'Payments page 2' }))

  await expect.element(page.getByRole('heading', { name: 'Payments page 2' })).toBeVisible()
  expect(elementByZone('invoices.activity')).toBe(activityZoneBefore)
  expect(page.getByLabelText('Activity note').element()).toBe(activityInputBefore)
  await expect.element(activityInput).toHaveValue('Draft unsaved')
  await expect.element(activityInput).toHaveFocus()
  expect(activityRequests).toEqual([])
  await manifestRequested.promise
})

test('updating a nested embed URL state refetches only that nested embed, leaving the view and outer embed untouched', async ({
  worker,
}) => {
  const viewRequests: string[] = []
  const outerRequests: string[] = []
  const innerRequests: { search: string; embedId: string | null }[] = []
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      viewRequests.push(request.url)
      const outerEmbed: EmbedNode = {
        kind: 'embed',
        id: 'payments',
        zone: {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'payments', args: ['42'] },
          slots: {
            content: [
              { kind: 'note', title: 'Payments outer' },
              {
                kind: 'embed',
                id: 'activity',
                zone: {
                  kind: 'zone',
                  address: { resource: 'invoices', zone: 'activity', args: ['42'] },
                  slots: { content: [{ kind: 'note', title: 'Activity page 1' }] },
                },
              },
            ],
          },
        },
      }
      return HttpResponse.json(
        { ...successResponse, content: [outerEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      outerRequests.push(request.url)
      return HttpResponse.json(
        { ...successResponse, content: [] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/activity/42', ({ request }) => {
      const url = new URL(request.url)
      innerRequests.push({
        search: decodeURIComponent(url.search),
        embedId: request.headers.get('x-backlit-embed-id'),
      })
      const currentPage = url.searchParams.get('e[activity][page]') ?? '1'
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'activity', args: ['42'] },
              slots: { content: [{ kind: 'note', title: `Activity page ${currentPage}` }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  function NoteBlock({ node }: { node: { kind: 'note'; title: string } }) {
    const currentZone = useCurrentZone()
    const pagination = useUrlState('page')
    return (
      <div>
        <h2>{node.title}</h2>
        {currentZone?.id === 'activity' && (
          <button type="button" onClick={() => pagination.set('3')}>
            Activity page 3
          </button>
        )}
      </div>
    )
  }

  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: NoteBlock },
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity page 1' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Activity page 3' }))

  await expect.element(page.getByRole('heading', { name: 'Activity page 3' })).toBeVisible()
  expect(viewRequests).toHaveLength(1)
  expect(outerRequests).toEqual([])
  expect(innerRequests).toEqual([{ search: '?e[activity][page]=3', embedId: 'activity' }])
  await manifestRequested.promise
})

test('writing a definesResult key removes same-scope dependsOnResult keys in one history entry while keeping sibling embed state', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/index', ({ request }) => {
      const url = new URL(request.url)
      const status = url.searchParams.get('v[status]') ?? 'all'
      const currentPage = url.searchParams.get('v[page]') ?? '1'
      const paymentsEmbed: EmbedNode = {
        kind: 'embed',
        id: 'payments',
        zone: {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'payments' },
          slots: { content: [{ kind: 'note', title: 'Payments embed' }] },
        },
      }
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { kind: 'note', title: `Invoices ${status} page ${currentPage}` },
            paymentsEmbed,
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  function FilterableNote({ node }: { node: { kind: 'note'; title: string } }) {
    const currentZone = useCurrentZone()
    const status = useUrlState('status', { definesResult: true })
    const pagination = useUrlState('page', { dependsOnResult: true })
    return (
      <div>
        <h2>{node.title}</h2>
        {currentZone === null && (
          <button type="button" onClick={() => status.set('paid')}>
            Filter paid
          </button>
        )}
        <output>
          {currentZone === null ? 'view' : currentZone.id}:page=
          {typeof pagination.value === 'string' ? pagination.value : 'none'}
        </output>
      </div>
    )
  }

  function Page() {
    const { useLocation } = useRouter()
    const { pathname, search } = useLocation()
    return (
      <>
        <output>
          {pathname}
          {search}
        </output>
        <BacklitView />
      </>
    )
  }

  const { App } = TanStackAppFactory.withHashHistory(
    '/invoices/index?v[page]=3&e[payments][page]=4'
  )
    .withRoutes(['/', '/invoices/index'])
    .withBlocks({ note: FilterableNote })
    .create(<Page />)
  await render(<App />)
  await expect.element(page.getByRole('heading', { name: 'Invoices all page 3' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Filter paid' }))

  await expect.element(page.getByRole('heading', { name: 'Invoices paid page 1' })).toBeVisible()
  await expect
    .element(page.getByText('/invoices/index?e[payments][page]=4&v[status]=paid', { exact: true }))
    .toBeVisible()
  await expect.element(page.getByText('view:page=none', { exact: true })).toBeVisible()
  await expect.element(page.getByText('payments:page=4', { exact: true })).toBeVisible()

  window.history.back()

  await expect.element(page.getByRole('heading', { name: 'Invoices all page 3' })).toBeVisible()
  await expect
    .element(page.getByText('/invoices/index?v[page]=3&e[payments][page]=4', { exact: true }))
    .toBeVisible()
  await manifestRequested.promise
})

test.each([
  { label: 'undefined', emptyValue: undefined },
  { label: 'empty string', emptyValue: '' },
  { label: 'empty array', emptyValue: [] as string[] },
  { label: 'empty object', emptyValue: {} },
])(
  'writing $label through useUrlState prunes the key and empty namespace from the URL',
  async ({ emptyValue }) => {
    function Page() {
      const { useLocation } = useRouter()
      const { pathname, search } = useLocation()
      const filter = useUrlState('filter')
      return (
        <>
          <button type="button" onClick={() => filter.set(emptyValue)}>
            Clear filter
          </button>
          <output>
            {pathname}
            {search}
          </output>
        </>
      )
    }

    const { Provider } = createBacklitTestProvider({
      initialPath: '/invoices/index?tab=billing&v[filter]=paid',
    })
    await render(<Page />, { wrapper: Provider })
    await expect
      .element(page.getByText('/invoices/index?tab=billing&v[filter]=paid', { exact: true }))
      .toBeVisible()

    await userEvent.click(page.getByRole('button', { name: 'Clear filter' }))

    await expect
      .element(page.getByText('/invoices/index?tab=billing', { exact: true }))
      .toBeVisible()
  }
)

test('browser Back and Forward restore exact view and embed content without stale inline fallback', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      const url = new URL(request.url)
      const viewTab = url.searchParams.get('v[tab]') ?? 'overview'
      const paymentsPage = url.searchParams.get('e[payments][page]') ?? '1'
      const paymentsEmbed: EmbedNode = {
        kind: 'embed',
        id: 'payments',
        zone: {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'payments', args: ['42'] },
          slots: { content: [{ kind: 'note', title: `Payments page ${paymentsPage}` }] },
        },
      }
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ kind: 'note', title: `Invoice tab ${viewTab}` }, paymentsEmbed],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      const paymentsPage = new URL(request.url).searchParams.get('e[payments][page]') ?? '1'
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'payments', args: ['42'] },
              slots: { content: [{ kind: 'note', title: `Payments page ${paymentsPage}` }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  function StatefulNote({ node }: { node: { kind: 'note'; title: string } }) {
    const currentZone = useCurrentZone()
    const viewTab = useUrlState('tab')
    const paymentsPage = useUrlState('page')
    return (
      <div>
        <h2>{node.title}</h2>
        {currentZone === null ? (
          <button type="button" onClick={() => viewTab.set('details')}>
            Details tab
          </button>
        ) : (
          <button type="button" onClick={() => paymentsPage.set('2')}>
            Payments page 2
          </button>
        )}
      </div>
    )
  }

  const { App } = TanStackAppFactory.withHashHistory('/invoices/show/42')
    .withRoutes(['/', '/invoices/show/$id'])
    .withBlocks({ note: StatefulNote })
    .create(<BacklitView />)
  await render(<App />)
  await expect.element(page.getByRole('heading', { name: 'Invoice tab overview' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Payments page 1' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Payments page 2' }))
  await expect.element(page.getByRole('heading', { name: 'Payments page 2' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Details tab' }))
  await expect.element(page.getByRole('heading', { name: 'Invoice tab details' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Payments page 2' })).toBeVisible()

  window.history.back()
  await expect.element(page.getByRole('heading', { name: 'Invoice tab overview' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Payments page 2' })).toBeVisible()

  window.history.back()
  await expect.element(page.getByRole('heading', { name: 'Invoice tab overview' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Payments page 1' })).toBeVisible()

  window.history.forward()
  await expect.element(page.getByRole('heading', { name: 'Payments page 2' })).toBeVisible()
  await manifestRequested.promise
})

test('useRefresh preserves current URL state when reloading a view or a zone inside BacklitView', async ({
  worker,
}) => {
  const viewSearches: string[] = []
  const zoneRequests: { search: string; embedId: string | null }[] = []
  const manifestRequested = Promise.withResolvers<undefined>()
  let viewVersion = 1
  let zoneVersion = 1
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      viewSearches.push(decodeURIComponent(new URL(request.url).search))
      const paymentsEmbed: EmbedNode = {
        kind: 'embed',
        id: 'payments',
        zone: {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'payments', args: ['42'] },
          slots: { content: [{ kind: 'note', title: `Payments v${zoneVersion}` }] },
        },
      }
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ kind: 'note', title: `Invoice v${viewVersion}` }, paymentsEmbed],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/payments/42', ({ request }) => {
      zoneRequests.push({
        search: decodeURIComponent(new URL(request.url).search),
        embedId: request.headers.get('x-backlit-embed-id'),
      })
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'payments', args: ['42'] },
              slots: { content: [{ kind: 'note', title: `Payments v${zoneVersion}` }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <button
          type="button"
          onClick={() => {
            viewVersion += 1
            void refresh()
          }}
        >
          Refresh view
        </button>
        <button
          type="button"
          onClick={() => {
            zoneVersion += 1
            void refresh({ zoneId: 'payments' })
          }}
        >
          Refresh payments
        </button>
        <BacklitView />
      </>
    )
  }

  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42?v[tab]=details&e[payments][page]=2',
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoice v1' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))
  await expect.element(page.getByRole('heading', { name: 'Payments v2' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  await expect.element(page.getByRole('heading', { name: 'Invoice v2' })).toBeVisible()

  expect(viewSearches).toEqual([
    '?v[tab]=details&e[payments][page]=2',
    '?v[tab]=details&e[payments][page]=2',
  ])
  expect(zoneRequests).toEqual([{ search: '?e[payments][page]=2', embedId: 'payments' }])
  await manifestRequested.promise
})
