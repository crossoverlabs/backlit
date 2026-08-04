/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { StatWidget, WidgetGroupNode } from '@backlit/contract'

import { withBacklit } from './story_support.tsx'
import { WidgetGroupBlock } from '../src/blocks/widget_group_block.tsx'

const stats: StatWidget[] = [
  {
    kind: 'stat',
    title: 'Total revenue',
    value: '$48,120',
    titleIcon: 'revenue',
    tone: 'success',
    description: '12% up on last month',
            descriptionIcon: 'trending-up',
    points: { values: [12, 18, 15, 22, 19, 26, 24, 31, 28, 35], label: 'Last 30 days' },
  },
  {
    kind: 'stat',
    title: 'Orders',
    value: '1,204',
    titleIcon: 'orders',
    tone: 'success',
    description: '4% up on last month',
            descriptionIcon: 'trending-up',
  },
  {
    kind: 'stat',
    title: 'Conversion',
    value: '3.2%',
    titleIcon: 'conversion',
    tone: 'danger',
    description: '0.4pt down on last month',
            descriptionIcon: 'trending-down',
  },
  {
    kind: 'stat',
    title: 'Active customers',
    value: '8,431',
    titleIcon: 'customers',
    description: 'Unchanged on last month',
  },
]

const meta: Meta<typeof WidgetGroupBlock> = {
  title: 'Blocks/WidgetGroupBlock',
  component: WidgetGroupBlock,
  decorators: [withBacklit()],
}

export default meta

type Story = StoryObj<typeof WidgetGroupBlock>

/**
 * Four peers. The group fills by track width rather than a column count, so
 * narrowing the viewport rewraps it without the node saying anything.
 */
export const Four: Story = {
  args: {
    node: { kind: 'widget-group', slots: { content: stats } } satisfies WidgetGroupNode,
  },
}

/** Widgets of unequal height still tile as peers; the grid stretches them. */
export const Mixed: Story = {
  args: {
    node: {
      kind: 'widget-group',
      slots: { content: [stats[0]!, stats[1]!] },
    } satisfies WidgetGroupNode,
  },
}

/** One widget in a group is legal and draws as a single tile, not full width. */
export const Single: Story = {
  args: {
    node: { kind: 'widget-group', slots: { content: [stats[0]!] } } satisfies WidgetGroupNode,
  },
}
