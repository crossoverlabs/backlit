/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { CategoryBarChart, WidgetNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { elementFor, testLink, testNavigate, testSearchParams } from './harness.tsx'

/** The emails of one send, by state. */
function categoryBar(extra: Partial<CategoryBarChart> = {}): CategoryBarChart {
  return {
    kind: 'category-bar',
    fields: {
      values: [
        { kind: 'number', name: 'sent', label: 'Sent', format: 'integer' },
        { kind: 'number', name: 'queued', label: 'Queued', format: 'integer' },
        { kind: 'number', name: 'bounced', label: 'Bounced', format: 'integer' },
      ],
    },
    data: { sent: 3000, queued: 1000, bounced: 0 },
    ...extra,
  }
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

/** The segments as the chart drew them, in order: the width and the colour. */
function segments(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>('[data-slot="category-bar-segment"]')].map(
    (segment) => ({
      // The width is a custom property, so that the segment can grow in.
      width: segment.style.getPropertyValue('--segment-width'),
      color: segment.style.backgroundColor,
    })
  )
}

describe('CategoryBarChart', () => {
  test('draws one segment per value, in the chart colour of its index, and none for zero', () => {
    const { container } = renderNode({ kind: 'widget', chart: categoryBar() })

    expect(segments(container)).toEqual([
      { width: '75%', color: 'var(--chart-1)' },
      { width: '25%', color: 'var(--chart-2)' },
    ])
  })

  test('names the bar with the field labels and the values through the first field', () => {
    renderNode({ kind: 'widget', chart: categoryBar() })

    expect(
      screen.getByRole('img', { name: 'Sent: 3,000, Queued: 1,000, Bounced: 0' })
    ).toBeInTheDocument()
  })

  test('draws the legend as a list of rows, and as one row when the option says so', () => {
    const { container } = renderNode({ kind: 'widget', chart: categoryBar() })
    const legend = elementFor(container, '[data-slot="category-bar-legend"]')
    expect(legend).toHaveAttribute('data-layout', 'vertical')
    expect([...legend.querySelectorAll('li')].map((row) => row.textContent)).toEqual([
      'Sent3,000',
      'Queued1,000',
      'Bounced0',
    ])

    const { container: second } = renderNode({
      kind: 'widget',
      chart: categoryBar({ options: { legendLayout: 'horizontal' } }),
    })
    expect(elementFor(second, '[data-slot="category-bar-legend"]')).toHaveAttribute(
      'data-layout',
      'horizontal'
    )
  })

  test('leaves the scale off when the options say so', () => {
    const { container } = renderNode({
      kind: 'widget',
      chart: categoryBar({ options: { showLabels: false } }),
    })

    expect(container.querySelector('[data-slot="category-bar-labels"]')).toBeNull()
  })

  test('draws a value that is no quantity as zero', () => {
    const { container } = renderNode({
      kind: 'widget',
      chart: categoryBar({ data: { sent: 10, queued: null, bounced: 'few' } }),
    })

    expect(segments(container)).toEqual([{ width: '100%', color: 'var(--chart-1)' }])
  })
})
