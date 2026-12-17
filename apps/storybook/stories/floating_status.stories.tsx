import type { Meta, StoryObj } from '@storybook/react-vite'
import { FloatingStatus } from '@usebacklit/design-system'

const meta = {
  title: 'Design System/FloatingStatus',
  component: FloatingStatus,
} satisfies Meta<typeof FloatingStatus>

export default meta

type Story = StoryObj<typeof meta>

export const RefreshAlert: Story = {
  args: {
    icon: 'warning',
    title: 'This page did not refresh.',
    description: 'It shows the data from before.',
    action: <button type="button">Try again</button>,
  },
}

export const ZoneRefreshAlert: Story = {
  args: {
    icon: 'warning',
    title: '2 parts of this page did not refresh.',
    description: 'It shows the data from before.',
    action: <button type="button">Try again</button>,
  },
}

export const SlowPage: Story = {
  args: {
    icon: 'spinner',
    title: 'This page is taking longer than usual',
  },
}

export const SlowZone: Story = {
  args: {
    icon: 'spinner',
    title: 'Part of this page is taking longer than usual',
  },
}
