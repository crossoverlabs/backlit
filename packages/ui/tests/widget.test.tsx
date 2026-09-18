/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { WidgetNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { elementFor, sparkAreaOf, testLink, testNavigate, testSearchParams } from './harness.tsx'

/** Stands in for an icon an application registers. */
function testIcon({ className }: { className?: string | undefined }) {
  return <svg data-testid="test-icon" className={className} />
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
        // The default set holds what the packages draw for themselves. An icon
        // a node names is the application's, so the tests register one.
        icons={{ customers: testIcon }}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

const subscribers = {
  kind: 'number',
  name: 'subscribers',
  label: 'Subscribers',
  format: 'integer',
} as const

describe('WidgetBlock stat', () => {
  test('draws the value through the field, and no change without a prior', () => {
    const { container } = renderNode({
      kind: 'widget',
      stat: { value: 12480, field: subscribers, delta: 'absolute' },
    })

    expect(container.querySelector('[data-slot="widget-stat"]')).toHaveTextContent('12,480')
    expect(container.querySelector('[data-slot="widget-change"]')).toBeNull()
  })

  test('draws the percent change from the prior, signed, with its direction', () => {
    const { container } = renderNode({
      kind: 'widget',
      stat: { value: 12480, field: subscribers, prior: 11900, delta: 'percent', tone: 'success' },
    })

    const change = elementFor(container, '[data-slot="widget-change"]')
    expect(change).toHaveTextContent('+4.9%')
    expect(change).toHaveClass('text-success-foreground')
    expect(change.querySelector('svg')).not.toBeNull()
  })

  test('draws the absolute change through the field', () => {
    const { container } = renderNode({
      kind: 'widget',
      stat: {
        value: 1240000,
        field: { kind: 'number', name: 'revenue', label: '', format: 'currency', currency: 'USD' },
        prior: 850000,
        delta: 'absolute',
      },
    })

    const stat = elementFor(container, '[data-slot="widget-stat"]')
    expect(stat).toHaveTextContent('$1,240,000')
    expect(container.querySelector('[data-slot="widget-change"]')).toHaveTextContent('+$390,000')
  })

  test('draws the absolute change of a percent field as points', () => {
    const { container } = renderNode({
      kind: 'widget',
      stat: {
        value: 0.42,
        field: { kind: 'number', name: 'openRate', label: '', format: 'percent' },
        prior: 0.4,
        delta: 'absolute',
        tone: 'danger',
      },
    })

    const change = elementFor(container, '[data-slot="widget-change"]')
    expect(change).toHaveTextContent('+2%')
    expect(change).toHaveClass('text-destructive-foreground')
  })

  test('draws no percent change from a prior of zero', () => {
    const { container } = renderNode({
      kind: 'widget',
      stat: { value: 12, field: subscribers, prior: 0, delta: 'percent' },
    })

    expect(container.querySelector('[data-slot="widget-change"]')).toBeNull()
  })

  test('draws the description under the value in the tone, with its icon', () => {
    renderNode({
      kind: 'widget',
      stat: {
        value: 3,
        field: subscribers,
        delta: 'absolute',
        tone: 'warning',
        description: '2 need a reply',
        descriptionIcon: 'trending-up',
      },
    })

    const description = screen.getByText('2 need a reply')
    expect(description).toHaveClass('text-warning-foreground')
    expect(description.querySelector('svg')).not.toBeNull()
  })

  test('draws the stat between the head and the foot', () => {
    const { container } = renderNode({
      kind: 'widget',
      title: 'Subscribers',
      stat: { value: 12480, field: subscribers, delta: 'absolute' },
      caption: 'Last 30 days',
    })

    const slots = [...container.querySelectorAll('[data-slot^="widget-"]')].map((element) =>
      element.getAttribute('data-slot')
    )
    expect(slots).toEqual(['widget-head', 'widget-stat', 'widget-foot'])
  })
})

describe('WidgetBlock chart', () => {
  test('draws a spark area chart through the chart registry, named by its series', () => {
    const { container } = renderNode({
      kind: 'widget',
      stat: { value: 12480, field: subscribers, delta: 'absolute', tone: 'success' },
      chart: sparkAreaOf([12, 18, 15], 'Subscribers'),
    })

    const chart = elementFor(container, '[data-slot="widget-chart"]')
    const spark = elementFor(chart, '[data-slot="spark-area-chart"]')
    expect(spark).toHaveAttribute('aria-label', 'Subscribers')
    expect(spark.querySelector('.recharts-area-curve')?.getAttribute('stroke')).toBe(
      'var(--chart-1)'
    )
  })

  test('draws no spark area chart for fewer than two rows', () => {
    const { container } = renderNode({
      kind: 'widget',
      chart: sparkAreaOf([12]),
    })

    expect(container.querySelector('[data-slot="spark-area-chart"]')).toBeNull()
  })

  test('draws the fallback in the place of a chart kind nothing can draw', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { container } = renderNode({
      kind: 'widget',
      title: 'Load',
      chart: { kind: 'gauge', value: 72 } as never,
    })

    expect(container.querySelector('[data-slot="chart-fallback"]')).toHaveTextContent('gauge')
    expect(screen.getByText('Load')).toBeInTheDocument()
    expect(warn).toHaveBeenCalledOnce()
    warn.mockRestore()
  })

  test('draws the stat above the chart', () => {
    const { container } = renderNode({
      kind: 'widget',
      stat: { value: 12480, field: subscribers, delta: 'absolute' },
      chart: sparkAreaOf([1, 2, 3]),
    })

    const slots = [...container.querySelectorAll('[data-slot^="widget-"]')].map((element) =>
      element.getAttribute('data-slot')
    )
    expect(slots).toEqual(['widget-stat', 'widget-chart'])
  })
})

describe('WidgetBlock', () => {
  test('draws the whole context: head, then foot', () => {
    const { container } = renderNode({
      kind: 'widget',
      title: 'Subscribers',
      titleIcon: 'customers',
      description: 'Last 30 days',
      footnote: 'Trending up this month',
      footnoteIcon: 'trending-up',
      footnoteTone: 'success',
      caption: 'Compared with the 30 days before',
    })

    const head = elementFor(container, '[data-slot="widget-head"]')
    expect(head).toHaveTextContent('Subscribers')
    expect(head).toHaveTextContent('Last 30 days')
    expect(head.querySelector('svg')).not.toBeNull()

    const foot = elementFor(container, '[data-slot="widget-foot"]')
    expect(foot).toHaveTextContent('Trending up this month')
    expect(foot).toHaveTextContent('Compared with the 30 days before')
    expect(foot.querySelector('svg')).not.toBeNull()
    expect(screen.getByText('Trending up this month')).toHaveClass('text-success-foreground')
  })

  test('draws neither head nor foot for a widget with no context', () => {
    const { container } = renderNode({ kind: 'widget' })

    expect(container.querySelector('[data-slot="widget"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="widget-head"]')).toBeNull()
    expect(container.querySelector('[data-slot="widget-foot"]')).toBeNull()
  })

  test('reads an untoned footnote as neutral', () => {
    renderNode({ kind: 'widget', footnote: 'Flat this month' })

    expect(screen.getByText('Flat this month')).toHaveClass('text-muted-foreground')
  })

  test('draws no icon for a name the registry does not have', () => {
    const { container } = renderNode({
      kind: 'widget',
      title: 'Refunds',
      titleIcon: 'not-a-registered-token',
    })

    expect(container.querySelector('[data-slot="widget-head"] svg')).toBeNull()
  })
})
