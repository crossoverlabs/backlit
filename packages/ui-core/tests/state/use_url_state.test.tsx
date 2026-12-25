import type React from 'react'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render, renderHook } from 'vitest-browser-react'

import {
  createMemoryRouter,
  E_MISSING_ROUTER_PROVIDER,
  E_MISSING_URL_STATE_PROVIDER,
  RouterProvider,
  UrlStateProvider,
  useUrlState,
  ViewScope,
  ZoneScope,
} from '../../src/main.ts'
import { createHistoryTestRouter } from '../helpers/history_router.tsx'

test('UrlStateProvider outside RouterProvider throws E_MISSING_ROUTER_PROVIDER', async () => {
  const rendering = render(<UrlStateProvider>{null}</UrlStateProvider>)

  await expect(rendering).rejects.toThrow(E_MISSING_ROUTER_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_ROUTER_PROVIDER' })
})

test('useUrlState outside UrlStateProvider throws E_MISSING_URL_STATE_PROVIDER', async () => {
  const rendering = renderHook(() => useUrlState('page'))

  await expect(rendering).rejects.toThrow(E_MISSING_URL_STATE_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_URL_STATE_PROVIDER' })
})

test('useUrlState reads and writes v[page] in view scope outside any ZoneScope', async () => {
  const history = createHistoryTestRouter('/invoices/index?v[page]=2')

  const { result, act } = await renderHook(() => useUrlState('page'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })

  expect(result.current.value).toBe('2')

  await act(() => {
    result.current.set('3')
  })

  expect(result.current.value).toBe('3')
  expect(history.currentPath()).toBe('/invoices/index?v[page]=3')
})

test('useUrlState reads and writes e[totals][page] inside a ZoneScope', async () => {
  const history = createHistoryTestRouter('/invoices/show/42?v[page]=2&e[totals][page]=4')

  const { result, act } = await renderHook(() => useUrlState('page'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>
          <ZoneScope id="totals" address={{ resource: 'invoices', zone: 'totals', args: ['42'] }}>
            {children}
          </ZoneScope>
        </UrlStateProvider>
      </RouterProvider>
    ),
  })

  expect(result.current.value).toBe('4')

  await act(() => {
    result.current.set('5')
  })

  expect(result.current.value).toBe('5')
  expect(history.currentPath()).toBe('/invoices/show/42?v[page]=2&e[totals][page]=5')
})

test('useUrlState targets the innermost ZoneScope when zones are nested', async () => {
  const history = createHistoryTestRouter(
    '/invoices/show/42?v[tab]=overview&e[outer][page]=1&e[inner][page]=2'
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function InnerPanel() {
    const innerPage = useUrlState('page')
    return (
      <>
        <output aria-label="inner-page">
          {typeof innerPage.value === 'string' ? innerPage.value : ''}
        </output>
        <button type="button" onClick={() => innerPage.set('9')}>
          Set inner page
        </button>
      </>
    )
  }

  await render(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <ZoneScope id="outer" address={{ resource: 'invoices', zone: 'outer' }}>
          <ZoneScope id="inner" address={{ resource: 'invoices', zone: 'inner' }}>
            <InnerPanel />
          </ZoneScope>
        </ZoneScope>
      </UrlStateProvider>
    </RouterProvider>
  )
  await expect.element(page.getByLabelText('inner-page')).toHaveTextContent('2')

  await userEvent.click(page.getByRole('button', { name: 'Set inner page' }))

  await expect.element(page.getByLabelText('inner-page')).toHaveTextContent('9')
  expect(history.currentPath()).toBe(
    '/invoices/show/42?v[tab]=overview&e[outer][page]=1&e[inner][page]=9'
  )
})

test('useUrlState resets to view scope inside a ViewScope nested under a ZoneScope', async () => {
  const history = createHistoryTestRouter('/invoices/show/42?v[tab]=overview&e[outer][page]=1')

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ResetViewPanel() {
    const tab = useUrlState('tab')
    return (
      <>
        <output aria-label="view-tab">{typeof tab.value === 'string' ? tab.value : ''}</output>
        <button type="button" onClick={() => tab.set('activity')}>
          Set view tab
        </button>
      </>
    )
  }

  await render(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <ZoneScope id="outer" address={{ resource: 'invoices', zone: 'outer' }}>
          <ViewScope state="ready">
            <ResetViewPanel />
          </ViewScope>
        </ZoneScope>
      </UrlStateProvider>
    </RouterProvider>
  )
  await expect.element(page.getByLabelText('view-tab')).toHaveTextContent('overview')

  await userEvent.click(page.getByRole('button', { name: 'Set view tab' }))

  await expect.element(page.getByLabelText('view-tab')).toHaveTextContent('activity')
  expect(history.currentPath()).toBe('/invoices/show/42?e[outer][page]=1&v[tab]=activity')
})

test('useUrlState reads and writes repeated arrays with literal brackets', async () => {
  const history = createHistoryTestRouter('/invoices/index?v[status]=paid&v[status]=open')

  const { result, act } = await renderHook(() => useUrlState('status'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })
  expect(result.current.value).toEqual(['paid', 'open'])

  await act(() => {
    result.current.set(['draft', 'overdue'])
  })

  expect(result.current.value).toEqual(['draft', 'overdue'])
  expect(history.currentPath()).toBe('/invoices/index?v[status]=draft&v[status]=overdue')
})

test('useUrlState reads and writes nested records with literal brackets', async () => {
  const history = createHistoryTestRouter('/invoices/index?v[filter][currency]=USD')

  const { result, act } = await renderHook(() => useUrlState('filter'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })
  expect(result.current.value).toEqual({ currency: 'USD' })

  await act(() => {
    result.current.set({ currency: 'EUR', region: 'EU' })
  })

  expect(result.current.value).toEqual({ currency: 'EUR', region: 'EU' })
  expect(history.currentPath()).toBe('/invoices/index?v[filter][currency]=EUR&v[filter][region]=EU')
})

test('useUrlState preserves all-digit embed IDs when updating view state', async () => {
  const history = createHistoryTestRouter(
    '/invoices/show/42?e[1234567890][page]=3&e[0][page]=4&v[sort]=asc'
  )
  const { result, act } = await renderHook(() => useUrlState('sort'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })

  await act(() => {
    result.current.set('desc')
  })

  expect(history.currentPath()).toBe(
    '/invoices/show/42?e[0][page]=4&e[1234567890][page]=3&v[sort]=desc'
  )
})

test('useUrlState reads and writes an all-digit embed ID slice without dropping the embed ID', async () => {
  const history = createHistoryTestRouter(
    '/invoices/show/42?e[1234567890][page]=3&e[0][page]=4&v[sort]=desc'
  )
  const { result, act } = await renderHook(() => useUrlState('page'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>
          <ZoneScope
            id="1234567890"
            address={{ resource: 'invoices', zone: 'payments', args: ['42'] }}
          >
            {children}
          </ZoneScope>
        </UrlStateProvider>
      </RouterProvider>
    ),
  })
  expect(result.current.value).toBe('3')

  await act(() => {
    result.current.set('8')
  })

  expect(history.currentPath()).toBe(
    '/invoices/show/42?v[sort]=desc&e[0][page]=4&e[1234567890][page]=8'
  )
})

test('useUrlState preserves foreign query parameters including repeated keys when setting a value', async () => {
  const history = createHistoryTestRouter('/invoices/index?utm_source=email&tag=a&tag=b&v[page]=2')
  const { result, act } = await renderHook(() => useUrlState('page'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })

  await act(() => {
    result.current.set('5')
  })

  expect(history.currentPath()).toBe('/invoices/index?utm_source=email&tag=a&tag=b&v[page]=5')
})

test('useUrlState preserves foreign query parameters including repeated keys when clearing a value', async () => {
  const history = createHistoryTestRouter('/invoices/index?utm_source=email&tag=a&tag=b&v[page]=2')
  const { result, act } = await renderHook(() => useUrlState('page'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })

  await act(() => {
    result.current.clear()
  })

  expect(history.currentPath()).toBe('/invoices/index?utm_source=email&tag=a&tag=b')
})

test('useUrlState ignores prototype pollution keys in the query string', async () => {
  const router = createMemoryRouter(
    '/invoices/index?v[__proto__][polluted]=1&v[constructor][prototype][polluted]=2&v[page]=3'
  )

  const { result } = await renderHook(
    () => ({
      page: useUrlState('page'),
      prototypeState: useUrlState('__proto__'),
      constructorState: useUrlState('constructor'),
    }),
    {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <RouterProvider router={router}>
          <UrlStateProvider>{children}</UrlStateProvider>
        </RouterProvider>
      ),
    }
  )

  expect(({} as Record<string, unknown>).polluted).toBeUndefined()
  expect(result.current.page.value).toBe('3')
  expect(result.current.prototypeState.value).toBeUndefined()
  expect(result.current.constructorState.value).toBeUndefined()
})

test.for([
  { label: 'undefined', emptyValue: undefined },
  { label: 'an empty string', emptyValue: '' },
  { label: 'an empty array', emptyValue: [] as string[] },
  { label: 'an array of empty strings', emptyValue: [''] },
  { label: 'an empty object', emptyValue: {} },
  { label: 'an object with only empty nested values', emptyValue: { currency: '', tags: [] } },
])('writing $label prunes the key and empty v container from the URL', async ({ emptyValue }) => {
  const history = createHistoryTestRouter('/invoices/index?v[filter][currency]=USD')
  const { result, act } = await renderHook(() => useUrlState('filter'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })

  await act(() => {
    result.current.set(emptyValue)
  })

  expect(result.current.value).toBeUndefined()
  expect(history.currentPath()).toBe('/invoices/index')
})

test('writing an array with empty strings prunes only the empty items', async () => {
  const history = createHistoryTestRouter('/invoices/index')
  const { result, act } = await renderHook(() => useUrlState('status'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })

  await act(() => {
    result.current.set(['paid', '', 'open'])
  })

  expect(result.current.value).toEqual(['paid', 'open'])
  expect(history.currentPath()).toBe('/invoices/index?v[status]=paid&v[status]=open')
})

test('writing a nested record with mixed empty and non-empty fields prunes only the empty fields', async () => {
  const history = createHistoryTestRouter('/invoices/index')
  const { result, act } = await renderHook(() => useUrlState('filter'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })

  await act(() => {
    result.current.set({ currency: 'USD', region: '', nested: { tag: '' } })
  })

  expect(result.current.value).toEqual({ currency: 'USD' })
  expect(history.currentPath()).toBe('/invoices/index?v[filter][currency]=USD')
})

test('clearing the last key in an embed prunes the empty e[embedId] and e containers from the URL', async () => {
  const history = createHistoryTestRouter('/invoices/show/42?e[totals][page]=2')
  const { result, act } = await renderHook(() => useUrlState('page'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>
          <ZoneScope id="totals" address={{ resource: 'invoices', zone: 'totals', args: ['42'] }}>
            {children}
          </ZoneScope>
        </UrlStateProvider>
      </RouterProvider>
    ),
  })

  await act(() => {
    result.current.clear()
  })

  expect(result.current.value).toBeUndefined()
  expect(history.currentPath()).toBe('/invoices/show/42')
})

test('useUrlState set defaults to history push with scroll false', async () => {
  const history = createHistoryTestRouter('/invoices/index')
  const { result, act } = await renderHook(() => useUrlState('page'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })

  await act(() => {
    result.current.set('2')
  })

  expect(history.navigations).toEqual([
    { to: '/invoices/index?v[page]=2', shouldReplace: false, shouldScroll: false },
  ])
  expect(history.entries).toEqual(['/invoices/index', '/invoices/index?v[page]=2'])
})

test('useUrlState set with replace true replaces the current entry with scroll false', async () => {
  const history = createHistoryTestRouter('/invoices/index?v[page]=2')
  const { result, act } = await renderHook(() => useUrlState('page'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })

  await act(() => {
    result.current.set('3', { replace: true })
  })

  expect(history.navigations).toEqual([
    { to: '/invoices/index?v[page]=3', shouldReplace: true, shouldScroll: false },
  ])
  expect(history.entries).toEqual(['/invoices/index?v[page]=3'])
})

test('useUrlState clear with replace true replaces the current entry with scroll false', async () => {
  const history = createHistoryTestRouter('/invoices/index?v[page]=3')
  const { result, act } = await renderHook(() => useUrlState('page'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })

  await act(() => {
    result.current.clear({ replace: true })
  })

  expect(history.navigations).toEqual([
    { to: '/invoices/index', shouldReplace: true, shouldScroll: false },
  ])
  expect(history.entries).toEqual(['/invoices/index'])
})

test('writing a definesResult key removes all dependsOnResult keys in the same scope in one history entry without touching other scopes', async () => {
  const history = createHistoryTestRouter(
    '/invoices/index?v[status]=open&v[page]=4&v[cursor]=abc&e[totals][page]=7'
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ViewControls() {
    const status = useUrlState('status', { definesResult: true })
    const pagination = useUrlState('page', { dependsOnResult: true })
    const cursor = useUrlState('cursor', { dependsOnResult: true })
    return (
      <>
        <output aria-label="view-status">
          {typeof status.value === 'string' ? status.value : ''}
        </output>
        <output aria-label="view-page">
          {typeof pagination.value === 'string' ? pagination.value : ''}
        </output>
        <output aria-label="view-cursor">
          {typeof cursor.value === 'string' ? cursor.value : ''}
        </output>
        <button type="button" onClick={() => status.set('paid')}>
          Filter paid
        </button>
      </>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function EmbedPagination() {
    const pagination = useUrlState('page', { dependsOnResult: true })
    return (
      <output aria-label="embed-page">
        {typeof pagination.value === 'string' ? pagination.value : ''}
      </output>
    )
  }

  await render(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <ViewControls />
        <ZoneScope id="totals" address={{ resource: 'invoices', zone: 'totals' }}>
          <EmbedPagination />
        </ZoneScope>
      </UrlStateProvider>
    </RouterProvider>
  )

  await userEvent.click(page.getByRole('button', { name: 'Filter paid' }))

  expect(history.navigations).toEqual([
    {
      to: '/invoices/index?e[totals][page]=7&v[status]=paid',
      shouldReplace: false,
      shouldScroll: false,
    },
  ])
  expect(history.entries).toHaveLength(2)
  await expect.element(page.getByLabelText('view-status')).toHaveTextContent('paid')
  await expect.element(page.getByLabelText('view-page')).toHaveTextContent('')
  await expect.element(page.getByLabelText('view-cursor')).toHaveTextContent('')
  await expect.element(page.getByLabelText('embed-page')).toHaveTextContent('7')
})

test('clearing a definesResult key in an embed scope removes dependsOnResult keys only in that embed scope', async () => {
  const history = createHistoryTestRouter(
    '/invoices/show/42?v[page]=3&e[totals][q]=acme&e[totals][page]=5&e[v][page]=9'
  )

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function TotalsControls() {
    const search = useUrlState('q', { definesResult: true })
    useUrlState('page', { dependsOnResult: true })
    return (
      <button type="button" onClick={() => search.clear()}>
        Clear totals search
      </button>
    )
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ViewPage() {
    useUrlState('page', { dependsOnResult: true })
    return null
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function EmbedNamedV() {
    useUrlState('page', { dependsOnResult: true })
    return null
  }

  await render(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <ViewPage />
        <ZoneScope id="totals" address={{ resource: 'invoices', zone: 'totals', args: ['42'] }}>
          <TotalsControls />
        </ZoneScope>
        <ZoneScope id="v" address={{ resource: 'invoices', zone: 'other', args: ['42'] }}>
          <EmbedNamedV />
        </ZoneScope>
      </UrlStateProvider>
    </RouterProvider>
  )

  await userEvent.click(page.getByRole('button', { name: 'Clear totals search' }))

  expect(history.navigations).toEqual([
    {
      to: '/invoices/show/42?v[page]=3&e[v][page]=9',
      shouldReplace: false,
      shouldScroll: false,
    },
  ])
})

test('unmounting one of two dependsOnResult hooks keeps the key cleared by definesResult writes', async () => {
  const history = createHistoryTestRouter('/invoices/index?v[status]=open&v[page]=4')

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function PageWatcher() {
    useUrlState('page', { dependsOnResult: true })
    return null
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Harness({ watcherCount }: { watcherCount: number }) {
    const status = useUrlState('status', { definesResult: true })
    return (
      <>
        {watcherCount >= 1 && <PageWatcher />}
        {watcherCount >= 2 && <PageWatcher />}
        <button type="button" onClick={() => status.set('paid')}>
          Set paid
        </button>
      </>
    )
  }

  const { rerender } = await render(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <Harness watcherCount={2} />
      </UrlStateProvider>
    </RouterProvider>
  )
  await rerender(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <Harness watcherCount={1} />
      </UrlStateProvider>
    </RouterProvider>
  )

  await userEvent.click(page.getByRole('button', { name: 'Set paid' }))

  expect(history.currentPath()).toBe('/invoices/index?v[status]=paid')
})

test('unmounting the last dependsOnResult hook stops the key from being cleared by definesResult writes', async () => {
  const history = createHistoryTestRouter('/invoices/index?v[status]=open&v[page]=4')

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function PageWatcher() {
    useUrlState('page', { dependsOnResult: true })
    return null
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Harness({ isWatchingPage }: { isWatchingPage: boolean }) {
    const status = useUrlState('status', { definesResult: true })
    return (
      <>
        {isWatchingPage && <PageWatcher />}
        <button type="button" onClick={() => status.set('draft')}>
          Set draft
        </button>
      </>
    )
  }

  const { rerender } = await render(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <Harness isWatchingPage />
      </UrlStateProvider>
    </RouterProvider>
  )
  await rerender(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <Harness isWatchingPage={false} />
      </UrlStateProvider>
    </RouterProvider>
  )

  await userEvent.click(page.getByRole('button', { name: 'Set draft' }))

  expect(history.currentPath()).toBe('/invoices/index?v[page]=4&v[status]=draft')
})

test('a sibling useUrlState without definesResult clears dependsOnResult keys while another hook registers definesResult for that key', async () => {
  const history = createHistoryTestRouter('/invoices/index?v[status]=open&v[page]=4')

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ResultDefiningFilter() {
    useUrlState('status', { definesResult: true })
    useUrlState('page', { dependsOnResult: true })
    return null
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function PlainStatusButton() {
    const status = useUrlState('status')
    return (
      <button type="button" onClick={() => status.set('paid')}>
        Plain set paid
      </button>
    )
  }

  await render(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <ResultDefiningFilter />
        <PlainStatusButton />
      </UrlStateProvider>
    </RouterProvider>
  )

  await userEvent.click(page.getByRole('button', { name: 'Plain set paid' }))

  expect(history.currentPath()).toBe('/invoices/index?v[status]=paid')
})

test('unmounting one of two definesResult hooks keeps a plain sibling write clearing dependsOnResult keys', async () => {
  const history = createHistoryTestRouter('/invoices/index?v[status]=open&v[page]=4')

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ResultDefiningFilter() {
    useUrlState('status', { definesResult: true })
    return null
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Harness({ filterCount }: { filterCount: number }) {
    useUrlState('page', { dependsOnResult: true })
    const status = useUrlState('status')
    return (
      <>
        {filterCount >= 1 && <ResultDefiningFilter />}
        {filterCount >= 2 && <ResultDefiningFilter />}
        <button type="button" onClick={() => status.set('paid')}>
          Plain set paid
        </button>
      </>
    )
  }

  const { rerender } = await render(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <Harness filterCount={2} />
      </UrlStateProvider>
    </RouterProvider>
  )
  await rerender(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <Harness filterCount={1} />
      </UrlStateProvider>
    </RouterProvider>
  )

  await userEvent.click(page.getByRole('button', { name: 'Plain set paid' }))

  expect(history.currentPath()).toBe('/invoices/index?v[status]=paid')
})

test('unmounting the last definesResult hook stops a plain sibling write from clearing dependsOnResult keys', async () => {
  const history = createHistoryTestRouter('/invoices/index?v[status]=open&v[page]=4')

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function ResultDefiningFilter() {
    useUrlState('status', { definesResult: true })
    return null
  }

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Harness({ isDefiningStatus }: { isDefiningStatus: boolean }) {
    useUrlState('page', { dependsOnResult: true })
    const status = useUrlState('status')
    return (
      <>
        {isDefiningStatus && <ResultDefiningFilter />}
        <button type="button" onClick={() => status.set('paid')}>
          Plain set paid
        </button>
      </>
    )
  }

  const { rerender } = await render(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <Harness isDefiningStatus />
      </UrlStateProvider>
    </RouterProvider>
  )
  await rerender(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <Harness isDefiningStatus={false} />
      </UrlStateProvider>
    </RouterProvider>
  )

  await userEvent.click(page.getByRole('button', { name: 'Plain set paid' }))

  expect(history.currentPath()).toBe('/invoices/index?v[page]=4&v[status]=paid')
})

test('a key registered with both definesResult and dependsOnResult keeps its own written value while clearing other dependsOnResult keys', async () => {
  const history = createHistoryTestRouter('/invoices/index?v[tab]=open&v[page]=4')

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function DualRoleControls() {
    const tab = useUrlState('tab', { definesResult: true, dependsOnResult: true })
    useUrlState('page', { dependsOnResult: true })
    return (
      <button type="button" onClick={() => tab.set('archived')}>
        Switch to archived
      </button>
    )
  }

  await render(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <DualRoleControls />
      </UrlStateProvider>
    </RouterProvider>
  )

  await userEvent.click(page.getByRole('button', { name: 'Switch to archived' }))

  expect(history.currentPath()).toBe('/invoices/index?v[tab]=archived')
})

test('two synchronous useUrlState writes in one click handler preserve both values', async () => {
  const history = createHistoryTestRouter('/invoices/index')

  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- test-scoped component defined inside the test body per ui-design-tests
  function Controls() {
    const status = useUrlState('status')
    const sort = useUrlState('sort')
    return (
      <button
        type="button"
        onClick={() => {
          status.set('paid')
          sort.set('amount')
        }}
      >
        Apply both
      </button>
    )
  }

  await render(
    <RouterProvider router={history.router}>
      <UrlStateProvider>
        <Controls />
      </UrlStateProvider>
    </RouterProvider>
  )

  await userEvent.click(page.getByRole('button', { name: 'Apply both' }))

  expect(history.currentPath()).toBe('/invoices/index?v[status]=paid&v[sort]=amount')
})

test('writing the exact value already in the URL does not push a duplicate history entry', async () => {
  const history = createHistoryTestRouter('/invoices/index?v[page]=2')

  const { result, act } = await renderHook(() => useUrlState('page'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <RouterProvider router={history.router}>
        <UrlStateProvider>{children}</UrlStateProvider>
      </RouterProvider>
    ),
  })

  await act(() => {
    result.current.set('2')
  })

  expect(history.navigations).toEqual([])
  expect(history.entries).toEqual(['/invoices/index?v[page]=2'])
})
