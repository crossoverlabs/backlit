/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { LineChart, WidgetNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { itemAt, testLink, testNavigate, testSearchParams } from './harness.tsx'

/** Revenue and refunds over three days. */
function lineChart(extra: Partial<LineChart> = {}): LineChart {
  return {
    kind: 'line',
    fields: {
      x: { kind: 'date', name: 'day', label: 'Day', precision: 'day' },
      series: [
        { kind: 'number', name: 'revenue', label: 'Revenue', format: 'currency', currency: 'USD' },
        { kind: 'number', name: 'refunds', label: 'Refunds', format: 'currency', currency: 'USD' },
      ],
    },
    data: [
      { day: '2026-09-01', revenue: 1200, refunds: 100 },
      { day: '2026-09-02', revenue: 800, refunds: 0 },
      { day: '2026-09-03', revenue: 1500, refunds: 50 },
    ],
    ...extra,
  }
}

/** The chart inside the widget that draws it. */
function widgetWith(chart: LineChart, extra: Partial<WidgetNode> = {}): WidgetNode {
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

/** The lines the chart drew, one path per series. */
function lines(container: HTMLElement): SVGPathElement[] {
  return [
    ...container.querySelectorAll<SVGPathElement>('[data-slot="line-chart"] .recharts-line-curve'),
  ]
}

describe('LineChart', () => {
  test('draws one line per series in the chart colour of its index', () => {
    const { container } = renderNode(widgetWith(lineChart()))

    const drawn = lines(container)
    expect(drawn).toHaveLength(2)
    expect(itemAt(drawn, 0).getAttribute('stroke')).toBe('var(--chart-1)')
    expect(itemAt(drawn, 1).getAttribute('stroke')).toBe('var(--chart-2)')
  })

  test('draws the x ticks through the date field and the y ticks through the first series', () => {
    renderNode(widgetWith(lineChart()))

    expect(screen.getByText('Sep 1')).toBeInTheDocument()
    expect(screen.getByText('Sep 3')).toBeInTheDocument()
    expect(screen.getAllByText('$0').length).toBeGreaterThan(0)
    expect(screen.getAllByText('$1,600').length).toBeGreaterThan(0)
  })

  test('names each series in the legend', () => {
    const { container } = renderNode(widgetWith(lineChart()))

    const legend = container.querySelector('[data-slot="chart-legend"]')
    expect(legend).toHaveTextContent('Revenue')
    expect(legend).toHaveTextContent('Refunds')
  })

  test('leaves the legend, the grid, and the axes off when the options say so', () => {
    const { container } = renderNode(
      widgetWith(
        lineChart({
          options: { showLegend: false, showGridLines: false, showXAxis: false, showYAxis: false },
        })
      )
    )

    expect(container.querySelector('[data-slot="chart-legend"]')).toBeNull()
    expect(container.querySelector('.recharts-cartesian-grid')).toBeNull()
    expect(container.querySelector('.recharts-cartesian-axis')).toBeNull()
  })

  test('draws under the title of the widget that holds it', () => {
    const { container } = renderNode(widgetWith(lineChart(), { title: 'Revenue' }))

    expect(
      screen.getByText('Revenue', { selector: '[data-slot="widget-head"] span' })
    ).toBeInTheDocument()
    const slots = [...container.querySelectorAll('[data-slot^="widget-"]')].map((element) =>
      element.getAttribute('data-slot')
    )
    expect(slots).toEqual(['widget-head', 'widget-chart'])
  })

  test('says so when there is no data', () => {
    renderNode(widgetWith(lineChart({ data: [] })))

    expect(screen.getByText('No data.')).toBeInTheDocument()
  })
})
