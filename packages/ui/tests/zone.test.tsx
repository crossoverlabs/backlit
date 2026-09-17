/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ReactNode } from 'react'
import type { WidgetNode, ZoneNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { useZoneRefresh } from '../src/hooks.ts'
import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

function stat(value: string): WidgetNode {
  return {
    kind: 'widget',
    title: 'Revenue',
    description: value,
    chart: { kind: 'sparkline', values: [1, 2] },
  }
}

function zoneNode(value: string): ZoneNode {
  return {
    kind: 'zone',
    name: 'revenue',
    resource: 'orders',
    view: 'overview',
    slots: { content: [stat(value)] },
  }
}

/*
 * Renders the boundary the way a view would, plus a button standing in for
 * whatever will eventually drive a refresh — a filter control, once zone state
 * lands.
 */
function renderZone(client: BacklitClientContract, node: ZoneNode, adapter = testSearchParams()) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  function Harness(): ReactNode {
    const refresh = useZoneRefresh()

    return (
      <>
        <button type="button" onClick={() => void refresh(node.resource, node.view, node.name)}>
          refresh
        </button>
        <BacklitNode node={node} />
      </>
    )
  }

  return render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={adapter}
      >
        <Harness />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

describe('ZoneBlock', () => {
  test('refetches itself with the new values when its own group changes', async () => {
    const adapter = testSearchParams()
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn(),
      getZone: vi.fn().mockResolvedValue({ kind: 'success', status: 200, node: zoneNode('$9.9M') }),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    renderZone(client, zoneNode('$1.2M'), adapter)
    expect(await screen.findByText('$1.2M')).toBeTruthy()

    act(() => adapter.write({ f: { revenue: { period: 'week' } } }, undefined))

    await waitFor(() =>
      expect(client.getZone).toHaveBeenCalledWith('orders', 'overview', 'revenue', undefined, {
        f: { revenue: { period: 'week' } },
      })
    )
    expect(await screen.findByText('$9.9M')).toBeTruthy()
    expect(client.getView).not.toHaveBeenCalled()
  })

  test('renders the content the whole-view response already carried', async () => {
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn(),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    renderZone(client, zoneNode('$1.2M'))

    // Seeded from the node, so the first paint costs no request.
    expect(await screen.findByText('$1.2M')).toBeTruthy()
    expect(client.getZone).not.toHaveBeenCalled()
  })

  test('refetches only itself and swaps its content in', async () => {
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn(),
      getZone: vi.fn().mockResolvedValue({ kind: 'success', status: 200, node: zoneNode('$9.9M') }),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    renderZone(client, zoneNode('$1.2M'))
    await screen.findByText('$1.2M')

    fireEvent.click(screen.getByRole('button', { name: 'refresh' }))

    // The partial replaced the region, and the whole view was never refetched.
    await waitFor(() => expect(screen.getByText('$9.9M')).toBeTruthy())
    // A zone in a collection view carries no row, and the address ends there.
    expect(client.getZone).toHaveBeenCalledWith('orders', 'overview', 'revenue', undefined, {})
    expect(client.getView).not.toHaveBeenCalled()
  })

  test('replaces its content with the fallback when a refetch answers an error', async () => {
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn(),
      getZone: vi.fn().mockResolvedValue({ kind: 'error', status: 404, code: 'E_ZONE_NOT_FOUND' }),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    renderZone(client, zoneNode('$1.2M'))
    await screen.findByText('$1.2M')

    fireEvent.click(screen.getByRole('button', { name: 'refresh' }))

    // The fallback stands in the zone's own region ([[0107]]): the stale
    // content is gone and the rest of the page is untouched.
    await screen.findByText('This content could not be loaded')
    expect(screen.queryByText('$1.2M')).not.toBeInTheDocument()
  })

  test('draws the fallback when a refetch answers a success that carries no node', async () => {
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn(),
      // The protocol says a zone request answers with a zone node ([[0100]]),
      // so this response breaks it.
      getZone: vi.fn().mockResolvedValue({ kind: 'success', status: 200 }),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    renderZone(client, zoneNode('$1.2M'))
    await screen.findByText('$1.2M')

    fireEvent.click(screen.getByRole('button', { name: 'refresh' }))

    await screen.findByText('This content could not be loaded')
    expect(screen.queryByText('$1.2M')).not.toBeInTheDocument()
  })
})
