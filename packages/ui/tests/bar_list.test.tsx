/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BarListWidget } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** A pipeline: stages ranked by value, with the deal count beside it. */
function barListNode(extra: Partial<BarListWidget> = {}): BarListWidget {
  return {
    kind: 'bar-list',
    fields: {
      label: {
        kind: 'enum',
        name: 'stage',
        label: 'Stage',
        options: [
          { value: 'inquiry', label: 'Inquiry' },
          { value: 'offer', label: 'Offer' },
        ],
      },
      values: [
        { kind: 'number', name: 'value', label: 'Value', format: 'integer' },
        { kind: 'number', name: 'count', label: 'Deals', format: 'integer' },
      ],
    },
    data: [
      { stage: 'inquiry', value: 400, count: 10 },
      { stage: 'offer', value: 100, count: 6 },
    ],
    ...extra,
  }
}

function renderNode(node: BarListWidget) {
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

/** The fill widths, in row order. */
function fills(container: HTMLElement): string[] {
  return [...container.querySelectorAll<HTMLElement>('[aria-hidden="true"]')].map(
    (fill) => fill.style.width
  )
}

describe('BarListBlock', () => {
  test('draws the label and every value through the field primitives, under a header', () => {
    renderNode(barListNode())

    expect(screen.getByText('Stage')).toBeInTheDocument()
    expect(screen.getByText('Value')).toBeInTheDocument()
    expect(screen.getByText('Deals')).toBeInTheDocument()
    expect(screen.getByText('Inquiry')).toBeInTheDocument()
    expect(screen.getByText('400')).toBeInTheDocument()
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getByText('Offer')).toBeInTheDocument()
  })

  test('fills each bar by the first value against the largest row', () => {
    const { container } = renderNode(barListNode())

    expect(fills(container)).toEqual(['100%', '25%'])
  })

  test('fills each bar against the max the node carries', () => {
    const { container } = renderNode(barListNode({ max: 800 }))

    expect(fills(container)).toEqual(['50%', '12.5%'])
  })

  test('reads a per-record currency value as the quantity', () => {
    const { container } = renderNode(
      barListNode({
        fields: {
          label: { kind: 'text', name: 'stage', label: '' },
          values: [{ kind: 'number', name: 'value', label: '', format: 'currency' }],
        },
        data: [
          { stage: 'a', value: { value: 50, currency: 'INR' } },
          { stage: 'b', value: { value: 200, currency: 'INR' } },
        ],
      })
    )

    expect(fills(container)).toEqual(['25%', '100%'])
    expect(screen.queryByText('Stage')).not.toBeInTheDocument()
  })

  test('draws the label as the host link when the bar leads somewhere', () => {
    renderNode(
      barListNode({
        targets: [{ kind: 'link', resource: 'deals', view: 'list' }],
        data: [{ stage: 'inquiry', value: 400, count: 10, $click: { target: 0 } }],
      })
    )

    expect(screen.getByRole('link', { name: 'Inquiry' })).toHaveAttribute('href', '/deals/list')
  })

  test('hands the search state of a bar to the host link', () => {
    renderNode(
      barListNode({
        targets: [{ kind: 'link', resource: 'deals', view: 'list' }],
        data: [
          {
            stage: 'inquiry',
            value: 400,
            count: 10,
            $click: { target: 0, search: { f: { stage: 'inquiry' } } },
          },
        ],
      })
    )

    expect(screen.getByRole('link', { name: 'Inquiry' })).toHaveAttribute(
      'href',
      '/deals/list?f[stage]=inquiry'
    )
  })

  test('draws the title when the node carries one', () => {
    renderNode(barListNode({ title: 'My pipeline' }))

    expect(screen.getByText('My pipeline')).toBeInTheDocument()
  })

  test('says so when there is no data', () => {
    renderNode(barListNode({ data: [] }))

    expect(screen.getByText('No data.')).toBeInTheDocument()
  })
})
