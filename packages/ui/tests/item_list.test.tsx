/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ItemListNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** A feed of two items that share nothing: a ticket and a pull request. */
function listNode(extra: Partial<ItemListNode> = {}): ItemListNode {
  return {
    kind: 'item-list',
    data: [
      {
        leading: [
          {
            field: { kind: 'date', name: 'at', label: 'When', displayVariant: 'time' },
            value: '2026-08-14T10:00:00.000Z',
          },
        ],
        title: [
          { field: { kind: 'text', name: 'sentence', label: '' }, value: 'Anita opened #412' },
        ],
        description: [{ field: { kind: 'text', name: 'repo', label: '' }, value: 'backlit/ui' }],
        meta: [
          {
            field: {
              kind: 'enum',
              name: 'status',
              label: '',
              displayVariant: 'badge',
              options: [{ value: 'open', label: 'Open' }],
            },
            value: 'open',
          },
        ],
        click: { kind: 'link', resource: 'tickets', view: 'detail', args: ['412'] },
      },
      {
        title: [
          { field: { kind: 'text', name: 'sentence', label: '' }, value: 'coderabbit opened a PR' },
        ],
        trailing: [
          {
            field: { kind: 'number', name: 'checks', label: '', format: 'integer' },
            value: 3,
          },
        ],
        actions: [{ kind: 'visit', resource: 'prs', view: 'detail', args: ['9'], text: 'View PR' }],
      },
    ],
    ...extra,
  }
}

function renderNode(node: ItemListNode) {
  const client: BacklitClientContract = {
    getManifest: vi.fn(),
    getView: vi.fn(),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

describe('ItemListBlock', () => {
  test('draws each item through its own fields', () => {
    renderNode(listNode())

    expect(screen.getByText(/10:00/)).toBeInTheDocument()
    expect(screen.getByText('Anita opened #412')).toBeInTheDocument()
    expect(screen.getByText('backlit/ui')).toBeInTheDocument()
    expect(screen.getByText('Open')).toBeInTheDocument()
    expect(screen.getByText('coderabbit opened a PR')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  test('draws the title as the host link when the item carries a click', () => {
    renderNode(listNode())

    expect(screen.getByRole('link', { name: 'Anita opened #412' })).toHaveAttribute(
      'href',
      '/tickets/detail/412'
    )
    expect(screen.queryByRole('link', { name: 'coderabbit opened a PR' })).not.toBeInTheDocument()
  })

  test('draws the actions menu only on the items that carry actions', () => {
    renderNode(listNode())

    expect(screen.getAllByRole('button', { name: 'Row actions' })).toHaveLength(1)
  })

  test('drops the description line in compact density', () => {
    renderNode(listNode({ density: 'compact' }))

    expect(screen.getByText('Anita opened #412')).toBeInTheDocument()
    expect(screen.queryByText('backlit/ui')).not.toBeInTheDocument()
  })

  test('says so when there are no items', () => {
    renderNode(listNode({ data: [] }))

    expect(screen.getByText('No items.')).toBeInTheDocument()
  })

  test('draws the pagination when the node carries it', () => {
    renderNode(
      listNode({
        pagination: {
          address: { kind: 'view', resource: 'feed', name: 'list' },
          keyword: 'p',
          definesResult: false,
          dependsOnResult: true,
          param: 'page',
          perPage: 25,
          total: 60,
        },
      })
    )

    expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument()
  })
})
