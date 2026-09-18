import type { Meta, StoryObj } from '@storybook/react-vite'

import { SparkAreaChart } from '../components/ui/spark_chart.tsx'

const meta = {
  title: 'Charts/SparkAreaChart',
  component: SparkAreaChart,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof SparkAreaChart>

export default meta
type Story = StoryObj<typeof meta>

const subscribers = [
  { day: 'Mon', Active: 4120, Sent: 3980 },
  { day: 'Tue', Active: 4180, Sent: 4010 },
  { day: 'Wed', Active: 4150, Sent: 3890 },
  { day: 'Thu', Active: 4260, Sent: 4120 },
  { day: 'Fri', Active: null, Sent: null },
  { day: 'Sat', Active: 4310, Sent: 4230 },
  { day: 'Sun', Active: 4420, Sent: 4300 },
]

export const Default: Story = {
  args: {
    'data': subscribers,
    'index': 'day',
    'categories': ['Active'],
    'connectNulls': true,
    'aria-label': 'Active subscribers, last 7 days',
  },
}

/** The scale starts near the smallest value, so a small change is visible. */
export const AutoMinValue: Story = {
  args: { ...Default.args, autoMinValue: true },
}

export const SolidFill: Story = {
  args: { ...Default.args, autoMinValue: true, fill: 'solid' },
}

export const NoFill: Story = {
  args: { ...Default.args, autoMinValue: true, fill: 'none' },
}

export const Monotone: Story = {
  args: { ...Default.args, autoMinValue: true, curveType: 'monotone' },
}

/** Friday has no value. The line has a gap there. */
export const WithGap: Story = {
  args: { ...Default.args, autoMinValue: true, connectNulls: false },
}

export const TwoCategories: Story = {
  args: { ...Default.args, autoMinValue: true, categories: ['Active', 'Sent'] },
}

/** The chart next to the figure that it gives a direction to. */
export const NextToAFigure: Story = {
  args: { ...Default.args, autoMinValue: true },
  render: (args) => (
    <div className="flex items-end gap-6">
      <div>
        <p className="text-sm text-muted-foreground">Active subscribers</p>
        <p className="text-2xl font-semibold tabular-nums">4,420</p>
      </div>
      <SparkAreaChart {...args} />
    </div>
  ),
}

export const Pending: Story = {
  args: { ...Default.args, autoMinValue: true, pending: true },
}
