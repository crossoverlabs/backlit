import type { Meta, StoryObj } from '@storybook/react-vite'

import { Separator } from '../components/ui/separator.tsx'

const meta = {
  title: 'UI/Separator',
  component: Separator,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    orientation: {
      control: 'select',
      options: ['horizontal', 'vertical'],
    },
    variant: {
      control: 'select',
      options: ['line', 'dot'],
    },
  },
} satisfies Meta<typeof Separator>

export default meta
type Story = StoryObj<typeof meta>

export const Horizontal: Story = {
  render: () => (
    <div className="w-80">
      <div className="space-y-1">
        <h4 className="text-sm font-medium">Backlit Dashboard</h4>
        <p className="text-sm text-muted-foreground">Manage your projects and team settings.</p>
      </div>
      <Separator className="my-4" />
      <div className="flex h-5 items-center gap-4 text-sm">
        <span>Home</span>
        <span>Projects</span>
        <span>Settings</span>
      </div>
    </div>
  ),
}

export const Vertical: Story = {
  render: () => (
    <div className="flex h-5 items-center gap-4 text-sm">
      <span>Home</span>
      <Separator orientation="vertical" />
      <span>Projects</span>
      <Separator orientation="vertical" />
      <span>Settings</span>
    </div>
  ),
}

/** Dots between the values of one line. */
export const Dot: Story = {
  render: () => (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <span>Email</span>
      <Separator variant="dot" />
      <span>Northwind Traders</span>
      <Separator variant="dot" />
      <span>Opened 3 times</span>
    </div>
  ),
}

export const InList: Story = {
  render: () => (
    <div className="w-80 rounded-lg border">
      <div className="p-4 text-sm">Account</div>
      <Separator />
      <div className="p-4 text-sm">Billing</div>
      <Separator />
      <div className="p-4 text-sm">Notifications</div>
    </div>
  ),
}
