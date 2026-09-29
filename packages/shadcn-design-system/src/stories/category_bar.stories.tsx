import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'

import { CategoryBar } from '../components/ui/category_bar.tsx'

const meta = {
  title: 'Charts/CategoryBar',
  component: CategoryBar,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CategoryBar>

export default meta
type Story = StoryObj<typeof meta>

const deliveries = [
  { name: 'Sent', value: 3820 },
  { name: 'Queued', value: 940 },
  { name: 'Bounced', value: 240 },
]

export const Default: Story = {
  args: {
    'values': deliveries.map((delivery) => delivery.value),
    'aria-label': 'Emails: 3820 sent, 940 queued, 240 bounced',
  },
  play: async ({ canvasElement }) => {
    const segments = canvasElement.querySelectorAll<HTMLElement>(
      '[data-slot="category-bar-segment"]'
    )
    await expect(segments).toHaveLength(3)
    await expect(segments[0]?.style.getPropertyValue('--segment-width')).toBe('76.4%')
  },
}

export const WithoutLabels: Story = {
  args: { ...Default.args, showLabels: false },
}

/** The marker is at 4,200 of 5,000, in the colour of the segment that contains it. */
export const WithMarker: Story = {
  args: { ...Default.args, marker: { value: 4200 } },
}

/** The marker is a button. It shows the text on hover and on focus. */
export const MarkerWithTooltip: Story = {
  args: { ...Default.args, marker: { value: 4200, tooltip: '4,200 processed' } },
}

/**
 * The legend below the bar names each category and gives its value. The
 * layout is `vertical`: one row for each category.
 */
export const WithCategories: Story = {
  args: {
    values: deliveries.map((delivery) => delivery.value),
    categories: deliveries.map((delivery) => delivery.name),
    valueFormatter: (value) => value.toLocaleString('en-US'),
  },
  play: async ({ canvas, canvasElement }) => {
    // The names and the values are the accessible name of the bar.
    await expect(
      canvas.getByRole('img', { name: 'Sent: 3,820, Queued: 940, Bounced: 240' })
    ).toBeVisible()

    // The legend is below the bar.
    const bar = canvas.getByRole('img')
    const legend = canvasElement.querySelector('[data-slot="category-bar-legend"]')
    if (legend === null) {
      throw new Error('The bar has no legend')
    }
    await expect(legend).toHaveAttribute('data-layout', 'vertical')
    await expect(legend.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      bar.getBoundingClientRect().bottom
    )
    await expect(legend.querySelectorAll('li')).toHaveLength(3)
    await expect(legend).toHaveTextContent('Queued940')
  },
}

/** One row for all categories, aligned to the end, as the legend of a line chart. */
export const HorizontalLegend: Story = {
  args: { ...WithCategories.args, legendLayout: 'horizontal' },
  play: async ({ canvasElement }) => {
    const legend = canvasElement.querySelector('[data-slot="category-bar-legend"]')
    await expect(legend).toHaveAttribute('data-layout', 'horizontal')
    await expect(legend).toHaveTextContent('Queued940')
  },
}

/** The legend only, without the scale of running totals above the bar. */
export const CategoriesWithoutLabels: Story = {
  args: { ...WithCategories.args, showLabels: false },
}

/**
 * A bar in a table cell: no scale and no legend. Each segment has the colour
 * of its state, and the names and the values show on hover and on focus.
 */
export const WithTooltip: Story = {
  decorators: [
    (Story) => (
      <div className="w-24">
        <Story />
      </div>
    ),
  ],
  args: {
    values: [1903, 64, 11482, 2417],
    categories: ['Waiting', 'Active', 'Delayed', 'Failed'],
    colors: [4, 1, 7, 8],
    valueFormatter: (value) => value.toLocaleString('en-US'),
    showLabels: false,
    showLegend: false,
    showTooltip: true,
  },
}

/** A value of zero has no segment. A small segment has no label. */
export const SmallAndZeroValues: Story = {
  args: { 'values': [4700, 0, 260, 40], 'aria-label': 'Emails by state' },
}

export const Pending: Story = {
  args: { ...Default.args, pending: true },
}

export const Empty: Story = {
  args: { 'values': [], 'aria-label': 'No emails' },
}
