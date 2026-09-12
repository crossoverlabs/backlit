/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TabsNode } from '@backlit/contract'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { withBacklit } from './story_support.tsx'
import { TabsBlock } from '../src/blocks/tabs_block.tsx'

const report: TabsNode['slots']['tabs'] = [
  {
    name: 'overview',
    title: 'Overview',
    icon: 'insights',
    slots: {
      content: [{ kind: 'callout', text: 'Delivered, opened, clicked, against the average.' }],
    },
  },
  {
    name: 'links',
    title: 'Links',
    count: 12,
    slots: { content: [{ kind: 'callout', text: 'The top links with their unique clicks.' }] },
  },
  {
    name: 'recipients',
    title: 'Recipients',
    count: 3,
    countTone: 'danger',
    countVariant: 'badge',
    slots: { content: [{ kind: 'callout', text: 'Subscribers who bounced.', tone: 'danger' }] },
  },
]

const meta: Meta<typeof TabsBlock> = {
  title: 'Blocks/TabsBlock',
  component: TabsBlock,
  decorators: [withBacklit()],
}

export default meta

type Story = StoryObj<typeof TabsBlock>

/** The default: pills that hug their content, the first tab open. */
export const Basic: Story = {
  args: { node: { kind: 'tabs', slots: { tabs: report } } satisfies TabsNode },
}

/** Tabs stretched across the list, opening on the second tab. */
export const Full: Story = {
  args: {
    node: {
      kind: 'tabs',
      width: 'full',
      initial: 'links',
      slots: { tabs: report },
    } satisfies TabsNode,
  },
}

/** Smaller tabs under a line, for a header that must not dominate. */
export const Compact: Story = {
  args: {
    node: { kind: 'tabs', density: 'compact', slots: { tabs: report } } satisfies TabsNode,
  },
}
