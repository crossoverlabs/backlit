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

import { useManifest, useView } from '../src/hooks.ts'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

function withProviders(client: BacklitClientContract) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return ({ children }: { children: ReactNode }) => (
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
}

describe('useManifest', () => {
  test('resolves the manifest from the client', async () => {
    const manifest = { preferences: { title: 'App' }, areas: {} }
    const client: BacklitClientContract = {
      getManifest: vi.fn().mockResolvedValue(manifest),
      getView: vi.fn(),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    const { result } = renderHook(() => useManifest(), { wrapper: withProviders(client) })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(manifest)
  })
})

describe('useView', () => {
  test('resolves a view response by address', async () => {
    const response = {
      kind: 'success',
      status: 200,
      node: { kind: 'view', id: 'list', slots: { content: [] } },
    }
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn().mockResolvedValue(response),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    const { result } = renderHook(() => useView('users', 'list'), {
      wrapper: withProviders(client),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(response)
    expect(client.getView).toHaveBeenCalledWith('users', 'list', undefined, {})
  })

  test('exposes the error response for a missing view', async () => {
    const response = { kind: 'error', status: 404, code: 'E_VIEW_NOT_FOUND' }
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn().mockResolvedValue(response),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    const { result } = renderHook(() => useView('users', 'missing'), {
      wrapper: withProviders(client),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(response)
  })
})

describe('provider guard', () => {
  test('throws when a hook runs with no Backlit provider', () => {
    const queryClient = new QueryClient()
    const onlyQuery = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )

    // React logs the thrown render error; silence it for this expected case.
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useManifest(), { wrapper: onlyQuery })).toThrowError(
      /No Backlit context/
    )
    spy.mockRestore()
  })
})
