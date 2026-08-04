/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StatWidget } from '@backlit/contract'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { withBacklit } from './story_support.tsx'
import { StatBlock } from '../src/blocks/stat_block.tsx'

const REVENUE_POINTS = [12, 18, 15, 22, 19, 26, 24, 31, 28, 35, 33, 41]

const meta: Meta<typeof StatBlock> = {
  title: 'Blocks/StatBlock',
  component: StatBlock,
  decorators: [withBacklit()],
}

export default meta

type Story = StoryObj<typeof StatBlock>

/** The whole widget: icon, figure, a toned trend line, and the points behind it. */
export const Full: Story = {
  args: {
    node: {
      kind: 'stat',
      title: 'Total revenue',
      value: '$48,120',
      titleIcon: 'revenue',
      tone: 'success',
      description: '12% up on last month',
            descriptionIcon: 'trending-up',
      points: { values: REVENUE_POINTS, label: 'Last 30 days' },
    } satisfies StatWidget,
  },
}

/** Everything but the title and the value is optional. */
export const Bare: Story = {
  args: {
    node: { kind: 'stat', title: 'Orders', value: '1,204' } satisfies StatWidget,
  },
}

/** A tone the renderer spends on the trend line and the sparkline stroke. */
export const Falling: Story = {
  args: {
    node: {
      kind: 'stat',
      title: 'Conversion',
      value: '3.2%',
      titleIcon: 'conversion',
      tone: 'danger',
      description: '0.4pt down on last month',
            descriptionIcon: 'trending-down',
      points: { values: [...REVENUE_POINTS].reverse(), label: 'Last 30 days' },
    } satisfies StatWidget,
  },
}

/** No tone: the trend reads neutral, exactly as an untoned enum option does. */
export const Untoned: Story = {
  args: {
    node: {
      kind: 'stat',
      title: 'Active customers',
      value: '8,431',
      titleIcon: 'customers',
      description: 'Unchanged on last month',
      points: { values: REVENUE_POINTS },
    } satisfies StatWidget,
  },
}

/**
 * An unknown icon token resolves to nothing and renders without one, rather
 * than failing.
 */
export const UnknownIcon: Story = {
  args: {
    node: {
      kind: 'stat',
      title: 'Refunds',
      value: '$1,940',
      titleIcon: 'not-a-registered-token',
      description: '3 this month',
    } satisfies StatWidget,
  },
}

/** A flat series has no range to normalise against and draws down the middle. */
export const FlatPoints: Story = {
  args: {
    node: {
      kind: 'stat',
      title: 'Open disputes',
      value: '2',
      tone: 'warning',
      points: { values: [2, 2, 2, 2, 2, 2], label: 'Last 6 weeks' },
    } satisfies StatWidget,
  },
}
