/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ItemTimelineNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** An incident: a triggered event with a severity marker, and a note with a body. */
function timelineNode(extra: Partial<ItemTimelineNode> = {}): ItemTimelineNode {
  return {
    kind: 'item-timeline',
    data: [
      {
        marker: [
          {
            field: {
              kind: 'enum',
              name: 'severity',
              label: 'Severity',
              options: [{ value: 'high', label: 'High severity', tone: 'danger' }],
            },
            value: 'high',
          },
        ],
        time: [
          {
            field: { kind: 'date', name: 'at', label: 'At', displayVariant: 'time' },
            value: '2026-08-14T10:00:00.000Z',
          },
        ],
        title: [
          { field: { kind: 'text', name: 'sentence', label: '' }, value: 'Checkout latency high' },
        ],
        description: [
          { field: { kind: 'text', name: 'service', label: '' }, value: 'checkout-api' },
        ],
        meta: [{ field: { kind: 'text', name: 'reference', label: '' }, value: 'INC-4021' }],
        click: { kind: 'link', resource: 'incidents', view: 'detail', args: ['4021'] },
      },
      {
        time: [
          {
            field: { kind: 'date', name: 'at', label: 'At', displayVariant: 'time' },
            value: '2026-08-14T10:04:00.000Z',
          },
        ],
        title: [
          { field: { kind: 'text', name: 'sentence', label: '' }, value: 'Anita added a note' },
        ],
        body: [
          { field: { kind: 'text', name: 'note', label: '' }, value: 'Rolling back the deploy.' },
        ],
        actions: [
          { kind: 'visit', resource: 'incidents', view: 'edit', args: ['4021'], text: 'Edit' },
        ],
      },
    ],
    ...extra,
  }
}

function renderNode(node: ItemTimelineNode) {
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

describe('ItemTimelineBlock', () => {
  test('draws each item through its own fields on one rail', () => {
    renderNode(timelineNode())

    expect(screen.getByText('Checkout latency high')).toBeInTheDocument()
    expect(screen.getByText('checkout-api')).toBeInTheDocument()
    expect(screen.getByText('INC-4021')).toBeInTheDocument()
    expect(screen.getByText('Anita added a note')).toBeInTheDocument()
    expect(screen.getByText('Rolling back the deploy.')).toBeInTheDocument()
    expect(screen.getAllByText(/10:0/)).toHaveLength(2)
  })

  test('names the marker for assistive technology', () => {
    renderNode(timelineNode())

    expect(screen.getByText('High severity')).toHaveClass('sr-only')
  })

  test('draws the title as the host link when the item carries a click', () => {
    renderNode(timelineNode())

    expect(screen.getByRole('link', { name: 'Checkout latency high' })).toHaveAttribute(
      'href',
      '/incidents/detail/4021'
    )
    expect(screen.queryByRole('link', { name: 'Anita added a note' })).not.toBeInTheDocument()
  })

  test('draws the actions menu only on the items that carry actions', () => {
    renderNode(timelineNode())

    expect(screen.getAllByRole('button', { name: 'Row actions' })).toHaveLength(1)
  })

  test('drops the description and the body in compact density', () => {
    renderNode(timelineNode({ density: 'compact' }))

    expect(screen.queryByText('checkout-api')).not.toBeInTheDocument()
    expect(screen.queryByText('Rolling back the deploy.')).not.toBeInTheDocument()
    expect(screen.getByText('INC-4021')).toBeInTheDocument()
  })

  test('says so when there are no events', () => {
    renderNode(timelineNode({ data: [] }))

    expect(screen.getByText('No events.')).toBeInTheDocument()
  })
})
