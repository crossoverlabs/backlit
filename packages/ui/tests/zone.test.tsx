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
import { sparkAreaOf, testLink, testNavigate, testSearchParams } from './harness.tsx'

function stat(value: string): WidgetNode {
  return {
    kind: 'widget',
    title: 'Revenue',
    description: value,
    chart: sparkAreaOf([1, 2]),
  }
}

function zoneNode(value: string): ZoneNode {
  return {
    kind: 'zone',
    id: 'orders_revenue',
    name: 'revenue',
    resource: 'orders',
    slots: { content: [stat(value)] },
  }
}

/*
 * Renders the boundary the way a view would, plus a button standing in for
 * whatever drives a refresh. The button refreshes the zone with `refreshes`,
 * by its ID ([[0208]]).
 */
function renderZone(
  client: BacklitClientContract,
  node: ZoneNode,
  adapter = testSearchParams(),
  refreshes: string = node.id
) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  function Harness(): ReactNode {
    const refresh = useZoneRefresh()

    return (
      <>
        <button type="button" onClick={() => void refresh(refreshes)}>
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

    // The zone's namespace in the URL is its ID.
    act(() => adapter.write({ f: { orders_revenue: { period: 'week' } } }, undefined))

    await waitFor(() =>
      expect(client.getZone).toHaveBeenCalledWith(
        'orders',
        'revenue',
        undefined,
        'orders_revenue',
        {
          f: { orders_revenue: { period: 'week' } },
        }
      )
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

  test('refetches only itself at its own address and swaps its content in', async () => {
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

    // The zone request replaced the region, and the whole view was never
    // refetched. A zone without params carries no args.
    await waitFor(() => expect(screen.getByText('$9.9M')).toBeTruthy())
    expect(client.getZone).toHaveBeenCalledWith(
      'orders',
      'revenue',
      undefined,
      'orders_revenue',
      {}
    )
    expect(client.getView).not.toHaveBeenCalled()
  })

  test('sends its args and its explicit ID', async () => {
    const node: ZoneNode = {
      kind: 'zone',
      id: 'done_todos',
      name: 'list',
      resource: 'todos',
      args: ['42'],
      slots: { content: [stat('$1.2M')] },
    }
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn(),
      getZone: vi.fn().mockResolvedValue({
        kind: 'success',
        status: 200,
        node: { ...node, slots: { content: [stat('$9.9M')] } },
      }),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    renderZone(client, node)
    await screen.findByText('$1.2M')

    fireEvent.click(screen.getByRole('button', { name: 'refresh' }))

    await waitFor(() => expect(screen.getByText('$9.9M')).toBeTruthy())
    expect(client.getZone).toHaveBeenCalledWith('todos', 'list', ['42'], 'done_todos', {})
  })

  test('does not refresh for an ID that only starts with its own', async () => {
    const node: ZoneNode = {
      kind: 'zone',
      id: 'todos_list_42_7',
      name: 'list',
      resource: 'todos',
      args: ['42', '7'],
      slots: { content: [stat('$1.2M')] },
    }
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn(),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    // `todos_list_42` is the start of `todos_list_42_7`, and it is a
    // different zone ([[0208]]).
    renderZone(client, node, testSearchParams(), 'todos_list_42')
    await screen.findByText('$1.2M')

    fireEvent.click(screen.getByRole('button', { name: 'refresh' }))

    await act(async () => {})
    expect(client.getZone).not.toHaveBeenCalled()
  })

  test('refreshes a nested zone on its own, and the outer zone stays', async () => {
    const inner: ZoneNode = {
      kind: 'zone',
      id: 'todos_list_42',
      name: 'list',
      resource: 'todos',
      args: ['42'],
      slots: { content: [stat('Inner before')] },
    }
    const outer: ZoneNode = {
      kind: 'zone',
      id: 'projects_board',
      name: 'board',
      resource: 'projects',
      slots: { content: [stat('Outer'), inner] },
    }
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn(),
      getZone: vi.fn().mockResolvedValue({
        kind: 'success',
        status: 200,
        node: { ...inner, slots: { content: [stat('Inner after')] } },
      }),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    renderZone(client, outer, testSearchParams(), 'todos_list_42')
    await screen.findByText('Inner before')
    expect(screen.getByText('Outer')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'refresh' }))

    // The inner zone goes to its own address. The outer zone is not asked.
    await waitFor(() => expect(screen.getByText('Inner after')).toBeTruthy())
    expect(screen.getByText('Outer')).toBeTruthy()
    expect(client.getZone).toHaveBeenCalledOnce()
    expect(client.getZone).toHaveBeenCalledWith('todos', 'list', ['42'], 'todos_list_42', {})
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
