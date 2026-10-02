/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RecordTimelineNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** A lead's activities, every position filled, narrowed per test. */
function timelineNode(extra: Partial<RecordTimelineNode> = {}): RecordTimelineNode {
  return {
    kind: 'record-timeline',
    fields: {
      marker: [
        {
          kind: 'enum',
          name: 'kind',
          label: 'Kind',
          options: [
            { value: 'call', label: 'Call', tone: 'info' },
            { value: 'note', label: 'Note' },
          ],
        },
      ],
      time: [{ kind: 'date', name: 'at', label: 'When', displayVariant: 'time' }],
      title: [{ kind: 'text', name: 'summary', label: 'Entry' }],
      description: [{ kind: 'text', name: 'agent', label: 'By' }],
      meta: [{ kind: 'text', name: 'outcome', label: 'Outcome' }],
      body: [{ kind: 'text', name: 'body', label: 'Body' }],
    },
    data: [
      {
        kind: 'call',
        at: '2026-08-14T10:00:00.000Z',
        summary: 'Called about the viewing',
        agent: 'Rahul Sharma',
        outcome: 'Answered',
        body: null,
      },
      {
        kind: 'note',
        at: '2026-08-14T11:30:00.000Z',
        summary: 'Budget confirmed',
        agent: 'Rahul Sharma',
        outcome: null,
        body: 'Up to 2.4 crore, ready to move in three months.',
      },
    ],
    ...extra,
  }
}

function renderNode(node: RecordTimelineNode) {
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

describe('RecordTimelineBlock', () => {
  test('draws every position through the field primitives', () => {
    renderNode(timelineNode())

    expect(screen.getByText('Called about the viewing')).toBeInTheDocument()
    expect(screen.getAllByText('Rahul Sharma')).toHaveLength(2)
    expect(screen.getByText('Answered')).toBeInTheDocument()
    expect(screen.getByText('Budget confirmed')).toBeInTheDocument()
    expect(screen.getByText('Up to 2.4 crore, ready to move in three months.')).toBeInTheDocument()
    expect(screen.getByText('Call')).toHaveClass('sr-only')
    expect(screen.getByText('Note')).toHaveClass('sr-only')
  })

  test('draws the title as the host link when the row leads somewhere', () => {
    renderNode(
      timelineNode({
        targets: [{ kind: 'link', resource: 'leads', view: 'detail' }],
        data: [
          {
            kind: 'call',
            at: '2026-08-14T10:00:00.000Z',
            summary: 'Called about the viewing',
            $click: { target: 0, args: ['42'] },
          },
        ],
      })
    )

    expect(screen.getByRole('link', { name: 'Called about the viewing' })).toHaveAttribute(
      'href',
      '/leads/detail/42'
    )
  })

  test('draws the row actions menu at the end of the header', () => {
    renderNode(
      timelineNode({
        targets: [{ kind: 'visit', resource: 'activities', view: 'edit' }],
        data: [
          {
            kind: 'call',
            at: '2026-08-14T10:00:00.000Z',
            summary: 'Called about the viewing',
            $actions: [{ target: 0, args: ['42'], text: 'Edit' }],
          },
        ],
      })
    )

    expect(screen.getByRole('button', { name: 'Row actions' })).toBeInTheDocument()
  })

  test('says so when there are no events', () => {
    renderNode(timelineNode({ data: [] }))

    expect(screen.getByText('No events.')).toBeInTheDocument()
  })

  test('draws the pagination when the node carries it', () => {
    renderNode(
      timelineNode({
        pagination: {
          address: { kind: 'view', resource: 'leads', name: 'detail' },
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
