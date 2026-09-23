import type { Meta, StoryObj } from '@storybook/react-vite'

import { CodeBlock } from '../components/ui/code_block.tsx'

const meta = {
  title: 'UI/CodeBlock',
  component: CodeBlock,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof CodeBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    children: JSON.stringify({ plan: 'pro', seats: 12, features: ['sso', 'audit'] }, null, 2),
  },
}

/** A long line scrolls inside the block, and a tall block stops at a height. */
export const LargePayload: Story = {
  args: {
    children: JSON.stringify(
      Array.from({ length: 40 }, (_, index) => ({
        id: index + 1,
        event: 'invoice.paid',
        url: `https://api.example.com/v1/invoices/in_${'x'.repeat(40)}${index}`,
      })),
      null,
      2
    ),
  },
}
