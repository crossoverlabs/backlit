/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BannerStore } from '../src/banner.ts'
import { BacklitBanner } from '../src/elements/banner.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

describe('BannerStore', () => {
  test('report adds an entry and a repeated key replaces it', () => {
    const store = new BannerStore()

    store.report({ key: 'offline', tone: 'warning', text: 'No internet connection.' })
    store.report({ key: 'offline', tone: 'warning', text: 'Still no connection.' })

    expect(store.entries()).toEqual([
      { key: 'offline', tone: 'warning', text: 'Still no connection.' },
    ])
  })

  test('clear removes the entry and notifies nobody for an absent key', () => {
    const store = new BannerStore()
    const listener = vi.fn()
    store.subscribe(listener)

    store.report({ key: 'offline', tone: 'warning', text: 'No internet connection.' })
    store.clear('offline')
    store.clear('offline')

    expect(store.entries()).toEqual([])
    // One notification for the report, one for the first clear. The second
    // clear held nothing, so a source can clear on every success for free.
    expect(listener).toHaveBeenCalledTimes(2)
  })

  test('entries keeps a stable reference between changes', () => {
    const store = new BannerStore()
    store.report({ key: 'offline', tone: 'warning', text: 'No internet connection.' })

    expect(store.entries()).toBe(store.entries())
  })
})

describe('BacklitBanner', () => {
  function renderBanner(store: BannerStore) {
    const client = {} as BacklitClientContract

    return render(
      <QueryClientProvider client={new QueryClient()}>
        <BacklitProvider
          banner={store}
          client={client}
          link={testLink}
          navigate={testNavigate}
          searchParams={testSearchParams()}
        >
          <BacklitBanner />
        </BacklitProvider>
      </QueryClientProvider>
    )
  }

  test('draws one strip per condition and none with an empty store', () => {
    const store = new BannerStore()
    renderBanner(store)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    act(() => {
      store.report({ key: 'offline', tone: 'warning', text: 'No internet connection.' })
      store.report({ key: 'server', tone: 'danger', text: 'The server cannot be reached.' })
    })

    expect(screen.getAllByRole('status')).toHaveLength(2)
    expect(screen.getByText('No internet connection.')).toBeInTheDocument()
    expect(screen.getByText('The server cannot be reached.')).toBeInTheDocument()
  })

  test('a cleared condition leaves the screen', () => {
    const store = new BannerStore()
    renderBanner(store)

    act(() => {
      store.report({ key: 'offline', tone: 'warning', text: 'No internet connection.' })
    })
    expect(screen.getByText('No internet connection.')).toBeInTheDocument()

    act(() => {
      store.clear('offline')
    })
    expect(screen.queryByText('No internet connection.')).not.toBeInTheDocument()
  })
})
