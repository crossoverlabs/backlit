/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SectionNode, TableNode } from '@backlit/contract'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { withBacklit } from './story_support.tsx'
import { SectionBlock } from '../src/blocks/section_block.tsx'

const orders: TableNode = {
  kind: 'table',
  fields: [
    { name: 'reference', label: 'Order', kind: 'text' },
    {
      name: 'total',
      label: 'Total',
      kind: 'number',
      displayVariant: { kind: 'currency', currency: 'USD' },
    },
    {
      name: 'status',
      label: 'Status',
      kind: 'enum',
      displayVariant: 'badge',
      options: [
        { value: 'paid', label: 'Paid', tone: 'success' },
        { value: 'pending', label: 'Pending', tone: 'warning' },
        { value: 'refunded', label: 'Refunded', tone: 'danger' },
      ],
    },
  ],
  data: [
    { reference: 'BL-1042', total: { value: 128.4, currency: 'USD' }, status: 'paid' },
    { reference: 'BL-1043', total: { value: 64, currency: 'USD' }, status: 'pending' },
    { reference: 'BL-1044', total: { value: 219.99, currency: 'USD' }, status: 'refunded' },
  ],
}

const refunds: TableNode = {
  ...orders,
  data: [
    {
      reference: 'BL-1044',
      total: { value: 219.99, currency: 'USD' },
      status: 'refunded',
    },
  ],
}

const meta: Meta<typeof SectionBlock> = {
  title: 'Blocks/SectionBlock',
  component: SectionBlock,
  decorators: [withBacklit()],
}

export default meta

type Story = StoryObj<typeof SectionBlock>

export const Titled: Story = {
  args: {
    node: {
      kind: 'section',
      title: 'Revenue',
      description: 'Rolling 30-day totals across every channel.',
      slots: { content: [orders] },
    } satisfies SectionNode,
  },
}

/** The description is optional; a section with only a title renders a single heading line. */
export const TitleOnly: Story = {
  args: {
    node: {
      kind: 'section',
      title: 'Revenue',
      slots: { content: [orders] },
    } satisfies SectionNode,
  },
}

/**
 * A section holds blocks of any kind, a section included, which is how
 * subsections are written.
 */
export const Subsections: Story = {
  args: {
    node: {
      kind: 'section',
      title: 'Revenue',
      description: 'Rolling 30-day totals across every channel.',
      slots: {
        content: [
          { kind: 'section', title: 'All orders', slots: { content: [orders] } },
          { kind: 'section', title: 'Refunded', slots: { content: [refunds] } },
        ],
      },
    } satisfies SectionNode,
  },
}

/**
 * Two blocks in one section render in the order they were authored and nothing
 * else — a section never arranges by looking at what its children are.
 */
export const TwoBlocks: Story = {
  args: {
    node: {
      kind: 'section',
      title: 'Orders',
      slots: { content: [orders, refunds] },
    } satisfies SectionNode,
  },
}

/** A section with no content is valid and renders as just its heading. */
export const Empty: Story = {
  args: {
    node: {
      kind: 'section',
      title: 'Revenue',
      description: 'Nothing to show for this period.',
      slots: { content: [] },
    } satisfies SectionNode,
  },
}
