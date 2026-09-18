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
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract, NavigateFunction } from '../src/types.ts'
import { itemAt, testLink, testNavigate, testSearchParams } from './harness.tsx'

/** A pipeline: stages with their value, the smaller stage first. */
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
      value: { kind: 'number', name: 'value', label: 'Value', format: 'integer' },
    },
    data: [
      { stage: 'offer', value: 100 },
      { stage: 'inquiry', value: 400 },
    ],
    ...extra,
  }
}

/** The chart inside the widget that draws it. */
function widgetWith(chart: BarListChart, extra: Partial<WidgetNode> = {}): WidgetNode {
  return { kind: 'widget', chart, ...extra }
}

function renderNode(node: WidgetNode, navigate: NavigateFunction = testNavigate) {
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
        navigate={navigate}
        searchParams={testSearchParams()}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

/** The bar of a row. Its width and its colour are custom properties, so that the bar can grow in. */
function barOf(row: HTMLElement) {
  return row.querySelector<HTMLElement>('[data-slot="bar-list-bar"]')
}

/** The rows as the chart drew them, in order: the name, the value, and the bar width. */
function rows(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>('[data-slot="bar-list-row"]')].map((row) => ({
    text: row.textContent,
    width: barOf(row)?.style.getPropertyValue('--bar-width'),
  }))
}

describe('BarListChart', () => {
  test('draws the label through its field, the value, and the bar against the largest row', () => {
    const { container } = renderNode(widgetWith(barList()))

    expect(rows(container)).toEqual([
      { text: 'Inquiry400', width: '100%' },
      { text: 'Offer100', width: '25%' },
    ])
  })

  test('keeps the order of the rows when the sort order is none', () => {
    const { container } = renderNode(widgetWith(barList({ options: { sortOrder: 'none' } })))

    expect(rows(container).map((row) => row.text)).toEqual(['Offer100', 'Inquiry400'])
  })

  test('formats every value in the currency of the record', () => {
    const { container } = renderNode(
      widgetWith(
        barList({
          fields: {
            label: { kind: 'text', name: 'stage', label: '' },
            value: { kind: 'number', name: 'value', label: '', format: 'currency' },
          },
          data: [
            { stage: 'a', value: { value: 50, currency: 'INR' } },
            { stage: 'b', value: { value: 200, currency: 'INR' } },
          ],
        })
      )
    )

    expect(rows(container)).toEqual([
      { text: 'b₹200', width: '100%' },
      { text: 'a₹50', width: '25%' },
    ])
  })

  test('draws a bar in the series colour that its row names, and in the first colour without one', () => {
    const { container } = renderNode(
      widgetWith(
        barList({
          data: [
            { stage: 'offer', value: 100, $color: 3 },
            { stage: 'inquiry', value: 400 },
            { stage: 'lost', value: 50, $color: 'red' },
          ],
        })
      )
    )

    const colours = [...container.querySelectorAll<HTMLElement>('[data-slot="bar-list-row"]')].map(
      (row) => barOf(row)?.style.getPropertyValue('--bar-color')
    )
    expect(colours).toEqual(['var(--chart-1)', 'var(--chart-3)', 'var(--chart-1)'])
  })

  test('draws plain rows when the node has no target', () => {
    renderNode(widgetWith(barList()))

    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  test('navigates to the target of the row that is clicked', () => {
    const navigate = vi.fn()
    renderNode(
      widgetWith(
        barList({
          targets: [{ kind: 'link', resource: 'deals', view: 'list' }],
          data: [
            { stage: 'offer', value: 100, $click: { target: 0, args: ['offer'] } },
            { stage: 'inquiry', value: 400, $click: { target: 0, args: ['inquiry'] } },
          ],
        })
      ),
      navigate
    )

    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(2)

    fireEvent.click(itemAt(buttons, 1))
    expect(navigate).toHaveBeenCalledExactlyOnceWith({
      resource: 'deals',
      view: 'list',
      args: ['offer'],
    })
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
