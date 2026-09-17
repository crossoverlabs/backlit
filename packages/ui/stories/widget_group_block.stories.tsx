/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { WidgetGroupNode, WidgetNode } from '@backlit/contract'

import { withBacklit } from './story_support.tsx'
import { WidgetGroupBlock } from '../src/blocks/widget_group_block.tsx'

const integer = (name: string, label: string) =>
  ({ kind: 'number', name, label, format: 'integer' }) as const

const revenue: WidgetNode = {
  kind: 'widget',
  title: 'Total revenue',
  titleIcon: 'revenue',
  stat: {
    value: 48120,
    field: { kind: 'number', name: 'revenue', label: '', format: 'currency', currency: 'USD' },
    prior: 42964,
    delta: 'percent',
    tone: 'success',
  },
  chart: {
    kind: 'sparkline',
    values: [12, 18, 15, 22, 19, 26, 24, 31, 28, 35],
    label: 'Last 30 days',
  },
}

const orders: WidgetNode = {
  kind: 'widget',
  title: 'Orders',
  titleIcon: 'orders',
  stat: {
    value: 1204,
    field: integer('orders', 'Orders'),
    prior: 1158,
    delta: 'percent',
    tone: 'success',
  },
}

const conversion: WidgetNode = {
  kind: 'widget',
  title: 'Conversion',
  titleIcon: 'conversion',
  stat: {
    value: 0.032,
    field: { kind: 'number', name: 'conversion', label: '', format: 'percent', decimals: 1 },
    prior: 0.036,
    delta: 'absolute',
    tone: 'danger',
  },
}

const customers: WidgetNode = {
  kind: 'widget',
  title: 'Active customers',
  titleIcon: 'customers',
  stat: {
    value: 8431,
    field: integer('customers', 'Customers'),
    delta: 'absolute',
    description: 'Unchanged on last month',
  },
}

const widgets: WidgetNode[] = [revenue, orders, conversion, customers]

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
    node: { kind: 'widget-group', slots: { content: widgets } } satisfies WidgetGroupNode,
  },
}

/** Widgets of unequal height still tile as peers; the grid stretches them. */
export const Mixed: Story = {
  args: {
    node: {
      kind: 'widget-group',
      slots: { content: [revenue, orders] },
    } satisfies WidgetGroupNode,
  },
}

/** One widget in a group is legal and draws as a single tile, not full width. */
export const Single: Story = {
  args: {
    node: { kind: 'widget-group', slots: { content: [revenue] } } satisfies WidgetGroupNode,
  },
}
