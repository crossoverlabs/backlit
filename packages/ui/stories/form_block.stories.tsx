/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FormFieldsNode, FormNode } from '@backlit/contract'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { withBacklit } from './story_support.tsx'
import { FormBlock } from '../src/blocks/form_block.tsx'

const customer: FormFieldsNode = {
  kind: 'form-fields',
  fields: [
    { kind: 'text', name: 'name', label: 'Full name' },
    { kind: 'text', name: 'email', label: 'Email', displayVariant: 'email' },
    {
      kind: 'enum',
      name: 'channel',
      label: 'Channel',
      description: 'Where this order came in from.',
      inputVariant: 'select',
      options: [
        { value: 'web', label: 'Web' },
        { value: 'phone', label: 'Phone' },
        { value: 'store', label: 'In store' },
      ],
    },
    {
      kind: 'text',
      name: 'notes',
      label: 'Notes',
      description: 'Anything the fulfilment team should know.',
      inputVariant: 'textarea',
    },
  ],
  peers: [['name', 'email']],
}

const meta: Meta<typeof FormBlock> = {
  title: 'Blocks/FormBlock',
  component: FormBlock,
  decorators: [withBacklit()],
}

export default meta

type Story = StoryObj<typeof FormBlock>

/** A bare form: field runs straight in the slot, submit drawn by the renderer. */
export const Basic: Story = {
  args: {
    node: {
      kind: 'form',
      target: { resource: 'orders', action: 'place' },
      submit: { label: 'Place order' },
      slots: { content: [customer] },
    } satisfies FormNode,
  },
}

/** The placement story: the same fields boxed in a panel, like any other block. */
export const InPanel: Story = {
  args: {
    node: {
      kind: 'form',
      target: { resource: 'orders', action: 'place' },
      submit: { label: 'Place order' },
      slots: {
        content: [
          {
            kind: 'panel',
            title: 'Customer',
            description: 'Who the order ships to.',
            slots: { content: [customer] },
          },
        ],
      },
    } satisfies FormNode,
  },
}

/** An edit form: initial values seed the controls, and clear puts them back. */
export const Seeded: Story = {
  args: {
    node: {
      kind: 'form',
      target: { resource: 'orders', action: 'update' },
      initial: {
        name: 'Harminder Virk',
        email: 'virk@example.com',
        channel: 'web',
        notes: 'Leave the parcel with the concierge.',
      },
      submit: { label: 'Save changes' },
      clear: { label: 'Reset' },
      slots: { content: [customer] },
    } satisfies FormNode,
  },
}
