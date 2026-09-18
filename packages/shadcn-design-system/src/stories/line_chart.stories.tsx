import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'

import { LineChart } from '../components/ui/line_chart.tsx'

const meta = {
  title: 'Charts/LineChart',
  component: LineChart,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof LineChart>

export default meta
type Story = StoryObj<typeof meta>

const growth = [
  { week: 'Jul 6', Subscribed: 124, Unsubscribed: 12 },
  { week: 'Jul 13', Subscribed: 141, Unsubscribed: 9 },
  { week: 'Jul 20', Subscribed: 118, Unsubscribed: 17 },
  { week: 'Jul 27', Subscribed: 163, Unsubscribed: 11 },
  { week: 'Aug 3', Subscribed: 172, Unsubscribed: 21 },
  { week: 'Aug 10', Subscribed: 158, Unsubscribed: 14 },
  { week: 'Aug 17', Subscribed: 196, Unsubscribed: 16 },
  { week: 'Aug 24', Subscribed: 211, Unsubscribed: 13 },
]

const rates = [
  { 'newsletter': 'Issue 1', 'Open rate': 48.2, 'Click rate': 9.1, 'Bounce rate': 1.4 },
  { 'newsletter': 'Issue 2', 'Open rate': 51.6, 'Click rate': 11.3, 'Bounce rate': 1.1 },
  { 'newsletter': 'Issue 3', 'Open rate': 46.9, 'Click rate': 8.4, 'Bounce rate': 2.3 },
  { 'newsletter': 'Issue 4', 'Open rate': 53.8, 'Click rate': 12.7, 'Bounce rate': 0.9 },
  { 'newsletter': 'Issue 5', 'Open rate': null, 'Click rate': null, 'Bounce rate': null },
  { 'newsletter': 'Issue 6', 'Open rate': 55.1, 'Click rate': 13.2, 'Bounce rate': 1.2 },
]

const sources = [
  'Website',
  'Referral',
  'Import',
  'Twitter',
  'API',
  'Podcast',
  'Event',
  'Partner',
  'Search',
  'Other',
]

const bySource = growth.map((row, rowIndex) => ({
  week: row.week,
  ...Object.fromEntries(
    sources.map((source, sourceIndex) => [
      source,
      20 + sourceIndex * 14 + ((rowIndex * (sourceIndex + 3)) % 11),
    ])
  ),
}))

export const Default: Story = {
  args: {
    data: growth,
    index: 'week',
    categories: ['Subscribed', 'Unsubscribed'],
  },
}

/** A fixed axis from 0 to 100, so that a small rate does not fill the plot. */
export const PercentValues: Story = {
  args: {
    data: rates,
    index: 'newsletter',
    categories: ['Open rate', 'Click rate', 'Bounce rate'],
    minValue: 0,
    maxValue: 100,
    valueFormatter: (value) => `${value}%`,
  },
}

/** One line for each of the ten series colours of the theme. */
export const TenCategories: Story = {
  args: { data: bySource, index: 'week', categories: sources },
}

/** The fifth issue has no values. The lines have a gap there. */
export const WithGap: Story = {
  args: { ...PercentValues.args, connectNulls: false },
}

export const ConnectNulls: Story = {
  args: { ...PercentValues.args, connectNulls: true },
}

export const AxisLabels: Story = {
  args: { ...Default.args, xAxisLabel: 'Week', yAxisLabel: 'Subscribers' },
}

export const Monotone: Story = {
  args: { ...Default.args, curveType: 'monotone' },
}

export const Step: Story = {
  args: { ...Default.args, curveType: 'step' },
}

/** The y axis starts near the smallest value and not at zero. */
export const AutoMinValue: Story = {
  args: { ...Default.args, categories: ['Subscribed'], autoMinValue: true },
}

export const StartEndOnly: Story = {
  args: { ...Default.args, startEndOnly: true },
}

/** The plot only: no axis, no grid, no legend, and no tooltip. */
export const PlotOnly: Story = {
  args: {
    ...Default.args,
    showXAxis: false,
    showYAxis: false,
    showGridLines: false,
    showLegend: false,
    showTooltip: false,
  },
}

/** A click on a point or on a legend item selects it. A second click removes the selection. */
export const Selectable: Story = {
  args: { ...Default.args, onValueChange: fn() },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const chart = canvasElement.querySelector('[data-slot="line-chart"]')
    const last = canvas.getAllByRole('button').at(-1)
    if (chart === null || last === undefined) {
      throw new Error('The chart has no legend')
    }

    // The legend is aligned to the end: the last item ends at the edge of the chart.
    const gap = chart.getBoundingClientRect().right - last.getBoundingClientRect().right
    await expect(Math.abs(gap)).toBeLessThan(2)

    await userEvent.click(canvas.getByRole('button', { name: 'Subscribed' }))
    await expect(args.onValueChange).toHaveBeenLastCalledWith({
      eventType: 'category',
      categoryClicked: 'Subscribed',
    })
    await expect(canvas.getByRole('button', { name: 'Subscribed' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )

    await userEvent.click(canvas.getByRole('button', { name: 'Subscribed' }))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
  },
}

export const Pending: Story = {
  args: { ...Default.args, pending: true },
}

export const Empty: Story = {
  args: { ...Default.args, data: [] },
}
