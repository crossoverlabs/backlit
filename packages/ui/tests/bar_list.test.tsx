/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BarListChart, WidgetNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { itemAt, testLink, testNavigate, testSearchParams } from './harness.tsx'

/** A pipeline: stages ranked by value, with the deal count beside it. */
function barList(extra: Partial<BarListChart> = {}): BarListChart {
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

/** The chart inside the widget that draws it. */
function widgetWith(chart: BarListChart, extra: Partial<WidgetNode> = {}): WidgetNode {
  return { kind: 'widget', chart, ...extra }
}

function renderNode(node: WidgetNode) {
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
        locale="en-US"
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

/** The bar lengths, in row order, as the chart drew them. */
function lengths(container: HTMLElement): number[] {
  return [...container.querySelectorAll<SVGRectElement>('[data-slot="bar-list"] rect')].map((bar) =>
    Number(bar.getAttribute('width'))
  )
}

describe('BarListChart', () => {
  test('draws the label on the axis and the first value at the end of its bar', () => {
    renderNode(widgetWith(barList()))

    expect(screen.getByText('Inquiry')).toBeInTheDocument()
    expect(screen.getByText('Offer')).toBeInTheDocument()
    expect(screen.getByText('400')).toBeInTheDocument()
    expect(screen.getByText('100')).toBeInTheDocument()
  })

  test('draws each bar by the first value against the largest row', () => {
    const { container } = renderNode(widgetWith(barList()))

    const drawn = lengths(container)
    const inquiry = itemAt(drawn, 0)

    expect(inquiry).toBeGreaterThan(0)
    expect(itemAt(drawn, 1) / inquiry).toBeCloseTo(0.25, 2)
  })

  test('draws each bar against the max the node carries', () => {
    const { container } = renderNode(widgetWith(barList({ max: 800 })))
    const { container: free } = renderNode(widgetWith(barList()))

    const capped = itemAt(lengths(container), 0)
    const full = itemAt(lengths(free), 0)
    expect(capped / full).toBeCloseTo(0.5, 2)
  })

  test('reads a per-record currency value as the quantity', () => {
    const { container } = renderNode(
      widgetWith(
        barList({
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
    )

    const drawn = lengths(container)
    expect(itemAt(drawn, 0) / itemAt(drawn, 1)).toBeCloseTo(0.25, 2)
    expect(screen.getByText('₹200')).toBeInTheDocument()
  })

  test('draws under the title of the widget that holds it', () => {
    const { container } = renderNode(widgetWith(barList(), { title: 'My pipeline' }))

    expect(screen.getByText('My pipeline')).toBeInTheDocument()
    const slots = [...container.querySelectorAll('[data-slot^="widget-"]')].map((element) =>
      element.getAttribute('data-slot')
    )
    expect(slots).toEqual(['widget-head', 'widget-chart'])
  })

  test('says so when there is no data', () => {
    renderNode(widgetWith(barList({ data: [] })))

    expect(screen.getByText('No data.')).toBeInTheDocument()
  })
})
