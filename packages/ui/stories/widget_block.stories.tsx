/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { WidgetNode } from '@backlit/contract'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { withBacklit } from './story_support.tsx'
import { WidgetBlock } from '../src/blocks/widget_block.tsx'

const meta: Meta<typeof WidgetBlock> = {
  title: 'Blocks/WidgetBlock',
  component: WidgetBlock,
  decorators: [withBacklit()],
}

export default meta

type Story = StoryObj<typeof WidgetBlock>

const subscribers = {
  kind: 'number',
  name: 'subscribers',
  label: 'Subscribers',
  format: 'integer',
} as const

/** The whole widget: the head with an icon, the stat with a change, the foot with a toned trend. */
export const Full: Story = {
  args: {
    node: {
      kind: 'widget',
      title: 'Subscribers',
      titleIcon: 'customers',
      description: 'Last 30 days',
      stat: { value: 12480, field: subscribers, prior: 11900, delta: 'percent', tone: 'success' },
      footnote: 'Trending up this month',
      footnoteIcon: 'trending-up',
      footnoteTone: 'success',
      caption: 'Compared with the 30 days before',
    } satisfies WidgetNode,
  },
}

/** A currency with an absolute change, drawn compact through the field. */
export const Revenue: Story = {
  args: {
    node: {
      kind: 'widget',
      title: 'Revenue',
      titleIcon: 'revenue',
      stat: {
        value: 1240000,
        field: {
          kind: 'number',
          name: 'revenue',
          label: '',
          format: 'currency',
          currency: 'INR',
          displayVariant: 'compact',
        },
        prior: 850000,
        delta: 'absolute',
        tone: 'success',
      },
    } satisfies WidgetNode,
  },
}

/** A rate falling: the absolute change draws as points, in the danger tone. */
export const Falling: Story = {
  args: {
    node: {
      kind: 'widget',
      title: 'Open rate',
      stat: {
        value: 0.38,
        field: { kind: 'number', name: 'openRate', label: '', format: 'percent', decimals: 1 },
        prior: 0.42,
        delta: 'absolute',
        tone: 'danger',
        description: 'Below the publication average',
        descriptionIcon: 'trending-down',
      },
    } satisfies WidgetNode,
  },
}

/** A value with a description and no prior: no change badge. */
export const NoPrior: Story = {
  args: {
    node: {
      kind: 'widget',
      title: 'Open disputes',
      stat: {
        value: 3,
        field: { kind: 'number', name: 'disputes', label: '', format: 'integer' },
        delta: 'absolute',
        tone: 'warning',
        description: '2 need a reply',
      },
    } satisfies WidgetNode,
  },
}

/** A title alone: the head and nothing else. */
export const TitleOnly: Story = {
  args: {
    node: { kind: 'widget', title: 'Open disputes' } satisfies WidgetNode,
  },
}

/** A footnote with no tone reads neutral. */
export const Untoned: Story = {
  args: {
    node: {
      kind: 'widget',
      title: 'Active customers',
      footnote: 'Unchanged on last month',
      caption: 'Last 30 days',
    } satisfies WidgetNode,
  },
}
