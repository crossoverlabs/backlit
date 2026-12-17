import type { Meta, StoryObj } from '@storybook/react-vite'
import { ErrorState, Icon } from '@usebacklit/design-system'

const meta = {
  title: 'Design System/ErrorState',
  component: ErrorState,
} satisfies Meta<typeof ErrorState>

export default meta

type Story = StoryObj<typeof meta>

export const NotFound: Story = {
  args: {
    icon: <Icon name="not-found" />,
    title: 'Page not found',
    description: 'The page you asked for does not exist or has moved.',
    meta: '404',
    action: <a href="/">Go to home</a>,
  },
}

export const ServerError: Story = {
  args: {
    icon: <Icon name="warning" />,
    title: 'This page did not load',
    description: 'The server returned an unexpected error.',
    meta: '500',
    action: <button type="button">Try again</button>,
  },
}

export const Offline: Story = {
  args: {
    icon: <Icon name="offline" />,
    title: 'Cannot reach the server',
    description: 'Check your connection and try again.',
    meta: 'No response',
    action: <button type="button">Try again</button>,
  },
}
