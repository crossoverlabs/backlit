import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'

import { BarList } from '../components/ui/bar_list.tsx'

const meta = {
  title: 'Charts/BarList',
  component: BarList,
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
} satisfies Meta<typeof BarList>

export default meta
type Story = StoryObj<typeof meta>

const sources = [
  { name: 'Website', value: 2140 },
  { name: 'Referral', value: 1260 },
  { name: 'Import', value: 640 },
  { name: 'Twitter', value: 310 },
  { name: 'API', value: 0 },
]

const links = [
  { name: 'backlit.dev/blog/pgmq-queues', value: 812, href: 'https://example.com/pgmq' },
  { name: 'backlit.dev/docs/getting-started', value: 594, href: 'https://example.com/start' },
  {
    name: 'backlit.dev/blog/a-very-long-address-that-does-not-fit-in-the-row-and-is-cut',
    value: 377,
    href: 'https://example.com/long',
  },
  { name: 'github.com/backlit', value: 41, href: 'https://example.com/github' },
]

export const Default: Story = {
  args: { data: sources },
}

/** Each bar names the series colour token that it draws in. */
export const RowColors: Story = {
  args: {
    data: [
      { name: 'Website', value: 2140, color: 1 },
      { name: 'Referral', value: 1260, color: 3 },
      { name: 'Import', value: 640, color: 4 },
      { name: 'Twitter', value: 310, color: 8 },
    ],
  },
  play: async ({ canvasElement }) => {
    const bars = canvasElement.querySelectorAll<HTMLElement>('[data-slot="bar-list-bar"]')
    await expect(bars[1]?.style.getPropertyValue('--bar-color')).toBe('var(--chart-3)')
    await expect(bars[1]?.style.getPropertyValue('--bar-width')).toBe('58.87850467289719%')
  },
}

export const ValueFormatter: Story = {
  args: { data: sources, valueFormatter: (value) => value.toLocaleString('en-US') },
}

export const Ascending: Story = {
  args: { data: sources, sortOrder: 'ascending' },
}

/** The rows stay in the order of the data. */
export const NoSort: Story = {
  args: {
    data: [sources[2], sources[0], sources[3], sources[1]].filter((bar) => bar !== undefined),
    sortOrder: 'none',
  },
}

/** Each name is a link. A long name is cut and does not move the value. */
export const WithLinks: Story = {
  args: { data: links },
}

/** Each row is a button. */
export const Selectable: Story = {
  args: { data: sources, onValueChange: fn() },
}

export const Pending: Story = {
  args: { data: sources, pending: true },
}

export const Empty: Story = {
  args: { data: [] },
}
