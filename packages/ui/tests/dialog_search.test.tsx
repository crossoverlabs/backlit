/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitProvider } from '../src/provider.tsx'
import { DialogIndexContext, SurfaceContext } from '../src/context.ts'
import { useSearchParams, useStateControl, useView } from '../src/hooks.ts'
import type { BacklitClientContract, StateControl } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/*
 * The search state seam takes the dialog's position in the host's stack
 * ([[0169]]): a page reads and writes the page's location, and each open
 * dialog reads and writes its own entry. The fake adapter holds one record
 * for the page and one per dialog, the way a router host reads the real
 * location for the page and a history state entry for each dialog.
 */

const PAGE = { f: { status: 'open' } }
const FIRST = { f: { status: 'won' } }
const SECOND = { f: { status: 'lost' } }

function withProviders(
  client: BacklitClientContract,
  adapter: ReturnType<typeof testSearchParams>,
  dialog: number | undefined
) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={adapter}
      >
        <SurfaceContext value={dialog === undefined ? 'page' : 'drawer'}>
          <DialogIndexContext value={dialog}>{children}</DialogIndexContext>
        </SurfaceContext>
      </BacklitProvider>
    </QueryClientProvider>
  )
}

function clientWith(response: unknown): BacklitClientContract {
  return {
    getManifest: vi.fn(),
    getView: vi.fn().mockResolvedValue(response),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  }
}

const VIEW = {
  kind: 'success',
  status: 200,
  node: { kind: 'view', id: 'list', slots: { content: [] } },
}

const FILTERS: StateControl = { keyword: 'f', definesResult: true, dependsOnResult: false }

describe('search state by dialog', () => {
  test('a page reads the page search and fetches with it', async () => {
    const client = clientWith(VIEW)
    const { result } = renderHook(() => useView('deals', 'list'), {
      wrapper: withProviders(client, testSearchParams(PAGE, [FIRST, SECOND]), undefined),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(client.getView).toHaveBeenCalledWith('deals', 'list', undefined, PAGE)
  })

  test('each open dialog reads its own search and fetches with it', async () => {
    const adapter = testSearchParams(PAGE, [FIRST, SECOND])
    const first = clientWith(VIEW)
    const second = clientWith(VIEW)

    const below = renderHook(() => useView('deals', 'list'), {
      wrapper: withProviders(first, adapter, 0),
    })
    const top = renderHook(() => useView('deals', 'list'), {
      wrapper: withProviders(second, adapter, 1),
    })

    await waitFor(() => expect(below.result.current.isSuccess).toBe(true))
    await waitFor(() => expect(top.result.current.isSuccess).toBe(true))
    expect(first.getView).toHaveBeenCalledWith('deals', 'list', undefined, FIRST, {
      mode: 'drawer',
    })
    expect(second.getView).toHaveBeenCalledWith('deals', 'list', undefined, SECOND, {
      mode: 'drawer',
    })
  })

  test('a write from a dialog lands on that dialog and leaves the others as they are', () => {
    const adapter = testSearchParams(PAGE, [FIRST, SECOND])
    const { result } = renderHook(
      () => ({ synchronizer: useStateControl(FILTERS), search: useSearchParams() }),
      { wrapper: withProviders(clientWith(VIEW), adapter, 1) }
    )

    expect(result.current.search).toEqual(SECOND)
    result.current.synchronizer.write(FILTERS, { f: { status: 'stale' } }, 1)

    expect(adapter.read(1)).toEqual({ f: { status: 'stale' } })
    expect(adapter.read(0)).toEqual(FIRST)
    expect(adapter.read()).toEqual(PAGE)
  })
})
