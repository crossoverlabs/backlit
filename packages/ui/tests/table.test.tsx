/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TableNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** A table of one numeric field, extended per test with state members. */
function tableNode(extra: Partial<TableNode> = {}): TableNode {
  return {
    kind: 'table',
    fields: [{ kind: 'number', name: 'id', label: 'Id' }],
    data: [{ id: 1 }, { id: 2 }],
    ...extra,
  }
}

/** The address every member carries; the zone rides in per test. */
const address = { resource: 'orders', view: 'list' }

function renderNode(node: TableNode, adapter = testSearchParams()) {
  const client: BacklitClientContract = {
    getManifest: vi.fn(),
    getView: vi.fn(),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={adapter}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )

  return adapter
}

describe('TableBlock | sorting', () => {
  const sorting = { ...address, param: 'by', columns: ['id'], applied: [] }

  test('cycles a header ascending, descending, cleared', () => {
    const adapter = renderNode(tableNode({ sorting }))

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Id' }))
    expect(adapter.read()).toEqual({ s: { by: 'id' } })
  })

  test('writes the descending form from an applied ascending sort', () => {
    const applied = [{ column: 'id', direction: 'asc' as const }]
    const adapter = renderNode(
      tableNode({ sorting: { ...sorting, applied } }),
      testSearchParams({ s: { by: 'id' } })
    )

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Id' }))
    expect(adapter.read()).toEqual({ s: { by: '-id' } })
  })

  test('removes the key from an applied descending sort', () => {
    const applied = [{ column: 'id', direction: 'desc' as const }]
    const adapter = renderNode(
      tableNode({ sorting: { ...sorting, applied } }),
      testSearchParams({ s: { by: '-id' } })
    )

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Id' }))
    expect(adapter.read()).toEqual({})
  })

  test("a sort write removes its boundary's dependent state", () => {
    const adapter = renderNode(
      tableNode({ sorting: { ...sorting, zone: 'activity' } }),
      testSearchParams({ p: { page: '3', activity: { page: '5' } } })
    )

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Id' }))
    expect(adapter.read()).toEqual({
      s: { activity: { by: 'id' } },
      p: { page: '3' },
    })
  })

  test('decorates no header when the node carries no sorting', () => {
    renderNode(tableNode())

    expect(screen.queryByRole('button', { name: 'Sort by Id' })).toBeNull()
  })
})

describe('TableBlock | pagination', () => {
  test('shows the range and pages forward under the scope', () => {
    const adapter = renderNode(
      tableNode({
        pagination: { ...address, zone: 'activity', param: 'page', page: 1, perPage: 2, total: 5 },
      })
    )

    expect(screen.getByText('1–2 of 5')).toBeTruthy()
    expect((screen.getByRole('button', { name: /previous/i }) as HTMLButtonElement).disabled).toBe(
      true
    )

    fireEvent.click(screen.getByRole('button', { name: /next/i }))
    expect(adapter.read()).toEqual({ p: { activity: { page: '2' } } })
  })

  test('a move back to page one removes the key', () => {
    const adapter = renderNode(
      tableNode({ pagination: { ...address, param: 'page', page: 2, perPage: 2, total: 5 } }),
      testSearchParams({ p: { page: '2' } })
    )

    fireEvent.click(screen.getByRole('button', { name: /previous/i }))
    expect(adapter.read()).toEqual({})
  })

  test('disables next on the known last page', () => {
    renderNode(
      tableNode({ pagination: { ...address, param: 'page', page: 3, perPage: 2, total: 5 } })
    )

    expect(screen.getByText('5–5 of 5')).toBeTruthy()
    expect((screen.getByRole('button', { name: /next/i }) as HTMLButtonElement).disabled).toBe(true)
  })

  test('without a total, a short page reads as the last one', () => {
    renderNode(tableNode({ pagination: { ...address, param: 'page', page: 2, perPage: 5 } }))

    expect(screen.getByText('Page 2')).toBeTruthy()
    expect((screen.getByRole('button', { name: /next/i }) as HTMLButtonElement).disabled).toBe(true)
  })

  test('draws no controls when the node carries no pagination', () => {
    renderNode(tableNode())

    expect(screen.queryByRole('button', { name: /next/i })).toBeNull()
  })
})
