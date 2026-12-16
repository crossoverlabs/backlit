import type { Meta, StoryObj } from '@storybook/react-vite'
import { Spinner } from '@usebacklit/design-system'

const meta = {
  title: 'Design System/Spinner',
  component: Spinner,
} satisfies Meta<typeof Spinner>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const NamedStatus: Story = {
  args: {
    'role': 'status',
    'aria-label': 'Loading',
    'aria-hidden': false,
  },
}
