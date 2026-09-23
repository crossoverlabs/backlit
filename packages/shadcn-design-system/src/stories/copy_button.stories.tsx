import type { Meta, StoryObj } from '@storybook/react-vite'

import { CopyButton } from '../components/ui/copy_button.tsx'

const meta = {
  title: 'UI/CopyButton',
  component: CopyButton,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof CopyButton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    value: '4f7c2a1e-9b3d-4e8f-a6c5-1d2b3c4d5e6f',
  },
}

/**
 * The control sits after the value it copies. The value draws in the mono
 * font, and the control writes the value it is given, not the drawn text.
 */
export const BesideAValue: Story = {
  args: {
    value: 'ORD-1042',
  },
  render: () => (
    <span className="inline-flex items-center gap-1 font-mono text-sm">
      ORD-1042
      <CopyButton value="ORD-1042" />
    </span>
  ),
}

/** The accessible name says what is copied when one control is not enough. */
export const WithLabel: Story = {
  args: {
    value: 'sk_live_51H8x2K',
    label: 'Copy the API key',
  },
}
