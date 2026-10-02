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
import { act, renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'

import { useActionResponse } from '../src/hooks.ts'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

const manifestKey = ['backlit', 'manifest']
const pendingListKey = ['backlit', 'view', 'subscribers', 'list', { status: 'pending' }, 'page']
// Two zones whose default IDs start the same way: `todos_list_42` is the start
// of `todos_list_42_7`, and they are different zones ([[0208]]).
const basketZoneKey = ['backlit', 'zone', 'todos_list_42', 'todos', 'list', '42', {}]
const totalsZoneKey = ['backlit', 'zone', 'todos_list_42_7', 'todos', 'list', '42', '7', {}]

/**
 * A cache with one entry of each kind, none of them on screen: what the
 * cache holds after a person visited these and moved on.
 */
function renderHandler() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  for (const key of [manifestKey, pendingListKey, basketZoneKey, totalsZoneKey]) {
    queryClient.setQueryData(key, { kind: 'success', status: 200 })
  }

  const client = {} as BacklitClientContract
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
      >
        {children}
      </BacklitProvider>
    </QueryClientProvider>
  )
  const { result } = renderHook(() => useActionResponse(), { wrapper })

  return {
    apply: (response: Parameters<typeof result.current>[0]) => act(() => result.current(response)),
    held: () =>
      [manifestKey, pendingListKey, basketZoneKey, totalsZoneKey].filter(
        (key) => queryClient.getQueryData(key) !== undefined
      ),
  }
}

describe('useActionResponse | the cache after an action', () => {
  test('a refresh of the page removes every entry that shows data, and keeps the manifest', () => {
    const { apply, held } = renderHandler()

    apply({ kind: 'refresh', status: 200 })

    expect(held()).toEqual([manifestKey])
  })

  test('a refresh of named zones removes the zones with those exact IDs only', () => {
    const { apply, held } = renderHandler()

    apply({ kind: 'refresh', status: 200, zones: ['todos_list_42'] })

    expect(held()).toEqual([manifestKey, pendingListKey, totalsZoneKey])
  })

  test('a refresh never matches a part of a zone ID', () => {
    const { apply, held } = renderHandler()

    apply({ kind: 'refresh', status: 200, zones: ['todos_list'] })

    expect(held()).toEqual([manifestKey, pendingListKey, basketZoneKey, totalsZoneKey])
  })

  test('a redirect removes every entry that shows data, because the action ran', () => {
    const { apply, held } = renderHandler()

    apply({
      kind: 'redirect',
      status: 303,
      target: { kind: 'view', resource: 'subscribers', view: 'list' },
    })

    expect(held()).toEqual([manifestKey])
  })

  test('a success on a page removes nothing', () => {
    const { apply, held } = renderHandler()

    apply({ kind: 'success', status: 200 })

    expect(held()).toEqual([manifestKey, pendingListKey, basketZoneKey, totalsZoneKey])
  })

  test('an error removes nothing', () => {
    const { apply, held } = renderHandler()

    apply({ kind: 'error', status: 422, code: 'E_VALIDATION', errors: [] })

    expect(held()).toEqual([manifestKey, pendingListKey, basketZoneKey, totalsZoneKey])
  })
})
