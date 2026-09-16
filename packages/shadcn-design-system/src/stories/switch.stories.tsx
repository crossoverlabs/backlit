import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { Switch } from '../components/ui/switch.tsx'

const meta = {
  title: 'UI/Switch',
  component: Switch,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['default', 'sm'],
    },
    checked: {
      control: 'boolean',
    },
    disabled: {
      control: 'boolean',
    },
  },
  args: {
    onCheckedChange: fn(),
  },
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Checked: Story = {
  args: {
    defaultChecked: true,
  },
}

export const Small: Story = {
  args: {
    size: 'sm',
    defaultChecked: true,
  },
}

export const Disabled: Story = {
  args: {
    disabled: true,
  },
}

export const DisabledChecked: Story = {
  args: {
    disabled: true,
    defaultChecked: true,
  },
}

export const Invalid: Story = {
  args: {
    'aria-invalid': true,
  },
}

export const WithLabel: Story = {
  render: () => (
    <label className="flex items-center gap-2 text-sm">
      <Switch defaultChecked />
      Airplane mode
    </label>
  ),
}

export const SwitchGroup: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <label className="flex items-center justify-between gap-4 text-sm">
        <span>Email notifications</span>
        <Switch defaultChecked />
      </label>
      <label className="flex items-center justify-between gap-4 text-sm">
        <span>Push notifications</span>
        <Switch />
      </label>
      <label className="flex items-center justify-between gap-4 text-sm">
        <span>Marketing emails</span>
        <Switch />
      </label>
    </div>
  ),
  decorators: [
    (Story) => (
      <div className="w-64">
        <Story />
      </div>
    ),
  ],
}
