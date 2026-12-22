import type { Meta, StoryObj } from '@storybook/react-vite'
import { Callout } from '@usebacklit/design-system'

const meta = {
  title: 'Design System/Callout',
  component: Callout,
} satisfies Meta<typeof Callout>

export default meta

type Story = StoryObj<typeof meta>

export const Neutral: Story = {
  args: {
    title: 'Scheduled maintenance',
    description: 'Invoices sync every 15 minutes from your billing provider.',
    tone: 'neutral',
  },
}

export const Info: Story = {
  args: {
    title: 'Automatic tax calculation enabled',
    description: 'Regional tax rates now apply to all newly created invoices.',
    tone: 'info',
  },
}

export const Success: Story = {
  args: {
    title: 'Invoice #1042 paid',
    description: 'Payment of $2,400.00 settled and the receipt was emailed.',
    tone: 'success',
  },
}

export const Warning: Story = {
  args: {
    title: 'Payment due in 3 days',
    description: 'No payment method is on file for this customer account.',
    tone: 'warning',
  },
}

export const Danger: Story = {
  args: {
    title: 'Payment failed',
    description: 'The bank declined the last charge. Retry or update the card.',
    tone: 'danger',
  },
}

export const TitleOnly: Story = {
  args: {
    title: 'Title-only callout with no description.',
    tone: 'info',
  },
}
