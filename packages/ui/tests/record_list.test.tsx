/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RecordListNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** A list of viewings with every position filled, narrowed per test. */
function listNode(extra: Partial<RecordListNode> = {}): RecordListNode {
  return {
    kind: 'record-list',
    fields: {
      leading: [
        { kind: 'date', name: 'at', label: 'When', displayVariant: 'time' },
        { kind: 'number', name: 'minutes', label: 'Minutes' },
      ],
      title: [{ kind: 'text', name: 'property', label: 'Property' }],
      description: [
        { kind: 'text', name: 'contact', label: 'Contact' },
        { kind: 'text', name: 'agent', label: 'Agent' },
      ],
      meta: [
        {
          kind: 'enum',
          name: 'status',
          label: 'Status',
          displayVariant: 'badge',
          options: [{ value: 'scheduled', label: 'Scheduled' }],
        },
      ],
      trailing: [
        { kind: 'number', name: 'price', label: 'Price', format: 'integer' },
        { kind: 'text', name: 'reference', label: 'Ref' },
      ],
    },
    data: [
      {
        at: '2026-08-14T10:00:00.000Z',
        minutes: 45,
        property: 'Prestige Lakeside',
        contact: 'Anita Rao',
        agent: 'Rahul Sharma',
        status: 'scheduled',
        price: 980,
        reference: 'PRP-1188',
      },
    ],
    ...extra,
  }
}

function renderNode(node: RecordListNode) {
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

describe('RecordListBlock', () => {
  test('draws every position through the field primitives', () => {
    renderNode(listNode())

    expect(screen.getByText(/10:00/)).toBeInTheDocument()
    expect(screen.getByText('45')).toBeInTheDocument()
    expect(screen.getByText('Prestige Lakeside')).toBeInTheDocument()
    expect(screen.getByText('Anita Rao')).toBeInTheDocument()
    expect(screen.getByText('Rahul Sharma')).toBeInTheDocument()
    expect(screen.getByText('Scheduled')).toBeInTheDocument()
    expect(screen.getByText('980')).toBeInTheDocument()
    expect(screen.getByText('PRP-1188')).toBeInTheDocument()
  })

  test('joins several fields on one line with a middle dot and skips an empty value', () => {
    const { container } = renderNode(
      listNode({
        data: [
          { property: 'Prestige Lakeside', contact: 'Anita Rao', agent: null },
          { property: 'Plot 14', contact: 'Mohammed Irfan', agent: 'Rahul Sharma' },
        ],
      })
    )

    const dots = container.querySelectorAll('[aria-hidden="true"]')
    expect(dots).toHaveLength(1)
    expect(screen.getByText('Mohammed Irfan')).toBeInTheDocument()
  })

  test('draws one field twice when it fills a stacked pair with two variants', () => {
    renderNode(
      listNode({
        fields: {
          leading: [
            { kind: 'date', name: 'at', label: 'When', displayVariant: 'date' },
            { kind: 'date', name: 'at', label: 'When', displayVariant: 'time' },
          ],
          title: [{ kind: 'text', name: 'property', label: 'Property' }],
        },
        data: [{ at: '2026-08-14T10:00:00.000Z', property: 'Prestige Lakeside' }],
      })
    )

    expect(screen.getByText(/Aug 14, 2026|14 Aug 2026/)).toBeInTheDocument()
    expect(screen.getByText(/10:00/)).toBeInTheDocument()
  })

  test('draws the title as the host link when the row leads somewhere', () => {
    renderNode(
      listNode({
        targets: [{ kind: 'link', resource: 'viewings', view: 'detail' }],
        data: [{ property: 'Prestige Lakeside', $click: { target: 0, args: ['42'] } }],
      })
    )

    expect(screen.getByRole('link', { name: 'Prestige Lakeside' })).toHaveAttribute(
      'href',
      '/viewings/detail/42'
    )
  })

  test('draws a plain title when the row leads nowhere', () => {
    renderNode(listNode({ data: [{ property: 'Prestige Lakeside' }] }))

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('Prestige Lakeside')).toBeInTheDocument()
  })

  test('drops the description line in compact density', () => {
    renderNode(listNode({ density: 'compact' }))

    expect(screen.getByText('Prestige Lakeside')).toBeInTheDocument()
    expect(screen.queryByText('Anita Rao')).not.toBeInTheDocument()
    expect(screen.getByText('Scheduled')).toBeInTheDocument()
  })

  test('draws the row actions menu at the end of the row', () => {
    renderNode(
      listNode({
        targets: [{ kind: 'visit', resource: 'viewings', view: 'edit' }],
        data: [
          { property: 'Prestige Lakeside', $actions: [{ target: 0, args: ['42'], text: 'Edit' }] },
        ],
      })
    )

    expect(screen.getByRole('button', { name: 'Row actions' })).toBeInTheDocument()
  })

  test('says so when there are no records', () => {
    renderNode(listNode({ data: [] }))

    expect(screen.getByText('No records.')).toBeInTheDocument()
  })

  test('draws the pagination when the node carries it', () => {
    renderNode(
      listNode({
        pagination: {
          address: { kind: 'view', resource: 'viewings', name: 'list' },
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
