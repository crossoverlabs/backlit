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

/** The sorting member's fixed half: the address and the sorter's identity. */
const sorting = {
  ...address,
  keyword: 's',
  definesResult: true,
  dependsOnResult: false,
  param: 'by',
  columns: ['id'],
}

/** The pagination member's fixed half: the address and the paginator's identity. */
const pagination = {
  ...address,
  keyword: 'p',
  definesResult: false,
  dependsOnResult: true,
  param: 'page',
}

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
  test('cycles a header ascending, descending, cleared', () => {
    const adapter = renderNode(tableNode({ sorting }))

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Id' }))
    expect(adapter.read()).toEqual({ s: { by: 'id' } })
  })

  test('writes the descending form from an applied ascending sort', () => {
    const adapter = renderNode(tableNode({ sorting }), testSearchParams({ s: { by: 'id' } }))

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Id' }))
    expect(adapter.read()).toEqual({ s: { by: '-id' } })
  })

  test('removes the key from an applied descending sort', () => {
    const adapter = renderNode(tableNode({ sorting }), testSearchParams({ s: { by: '-id' } }))

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Id' }))
    expect(adapter.read()).toEqual({})
  })

  test("a sort write removes its boundary's dependent state", () => {
    const adapter = renderNode(
      tableNode({
        sorting: { ...sorting, zone: 'activity' },
        pagination: { ...pagination, zone: 'activity', perPage: 2 },
      }),
      testSearchParams({ p: { page: '3', activity: { page: '5' } } })
    )

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Id' }))
    expect(adapter.read()).toEqual({
      s: { activity: { by: 'id' } },
      p: { page: '3' },
    })
  })

  test('a shift-click adds a second column at the end', () => {
    const adapter = renderNode(
      tableNode({
        fields: [
          { kind: 'number', name: 'id', label: 'Id' },
          { kind: 'text', name: 'name', label: 'Name' },
        ],
        data: [{ id: 1, name: 'a' }],
        sorting: { ...sorting, columns: ['id', 'name'] },
      }),
      testSearchParams({ s: { by: '-id' } })
    )

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Name' }), { shiftKey: true })
    expect(adapter.read()).toEqual({ s: { by: '-id,name' } })
  })

  test('shows a priority number on each header when two columns apply', () => {
    renderNode(
      tableNode({
        fields: [
          { kind: 'number', name: 'id', label: 'Id' },
          { kind: 'text', name: 'name', label: 'Name' },
        ],
        data: [{ id: 1, name: 'a' }],
        sorting: { ...sorting, columns: ['id', 'name'] },
      }),
      testSearchParams({ s: { by: '-name,id' } })
    )

    expect(screen.getByRole('button', { name: 'Sort by Name' }).textContent).toContain('1')
    expect(screen.getByRole('button', { name: 'Sort by Id' }).textContent).toContain('2')
  })

  test('marks the primary sorted column header for assistive tech', () => {
    renderNode(tableNode({ sorting }), testSearchParams({ s: { by: '-id' } }))

    const [header] = screen.getAllByRole('columnheader')
    expect(header!.getAttribute('aria-sort')).toBe('descending')
  })

  test('decorates no header when the node carries no sorting', () => {
    renderNode(tableNode())

    expect(screen.queryByRole('button', { name: 'Sort by Id' })).toBeNull()
  })
})

describe('TableBlock | pagination', () => {
  test('shows the range and pages forward under the scope', () => {
    const adapter = renderNode(
      tableNode({ pagination: { ...pagination, zone: 'activity', perPage: 2, total: 5 } })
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
      tableNode({ pagination: { ...pagination, perPage: 2, total: 5 } }),
      testSearchParams({ p: { page: '2' } })
    )

    fireEvent.click(screen.getByRole('button', { name: /previous/i }))
    expect(adapter.read()).toEqual({})
  })

  test('disables next on the known last page', () => {
    renderNode(
      tableNode({ pagination: { ...pagination, perPage: 2, total: 5 } }),
      testSearchParams({ p: { page: '3' } })
    )

    expect(screen.getByText('5–5 of 5')).toBeTruthy()
    expect((screen.getByRole('button', { name: /next/i }) as HTMLButtonElement).disabled).toBe(true)
  })

  test('without a total, a short page reads as the last one', () => {
    renderNode(
      tableNode({ pagination: { ...pagination, perPage: 5 } }),
      testSearchParams({ p: { page: '2' } })
    )

    expect(screen.getByText('Page 2')).toBeTruthy()
    expect((screen.getByRole('button', { name: /next/i }) as HTMLButtonElement).disabled).toBe(true)
  })

  test('draws no controls when the node carries no pagination', () => {
    renderNode(tableNode())

    expect(screen.queryByRole('button', { name: /next/i })).toBeNull()
  })
})
