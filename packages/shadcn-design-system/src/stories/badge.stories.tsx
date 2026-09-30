import type { Meta, StoryObj } from '@storybook/react-vite'
import { CheckCircleIcon, CheckIcon, InfoIcon, SparkleIcon, WarningIcon } from './story_icons.tsx'

import { Badge, BadgeGroup } from '../components/ui/badge.tsx'

const meta = {
  title: 'UI/Badge',
  component: Badge,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: [
        'default',
        'secondary',
        'destructive',
        'success',
        'warning',
        'info',
        'outline',
        'ghost',
        'link',
      ],
    },
  },
  args: {
    children: 'Badge',
  },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Secondary: Story = {
  args: {
    variant: 'secondary',
  },
}

export const Destructive: Story = {
  args: {
    variant: 'destructive',
  },
}

export const Success: Story = {
  render: () => (
    <Badge variant="success">
      <CheckCircleIcon data-icon="inline-start" />
      Success
    </Badge>
  ),
}

export const Warning: Story = {
  render: () => (
    <Badge variant="warning">
      <WarningIcon data-icon="inline-start" />
      Warning
    </Badge>
  ),
}

export const Info: Story = {
  render: () => (
    <Badge variant="info">
      <InfoIcon data-icon="inline-start" />
      Info
    </Badge>
  ),
}

export const Outline: Story = {
  args: {
    variant: 'outline',
  },
}

export const Ghost: Story = {
  args: {
    variant: 'ghost',
  },
}

export const Link: Story = {
  args: {
    variant: 'link',
  },
}

export const WithIcon: Story = {
  render: () => (
    <Badge variant="secondary">
      <SparkleIcon data-icon="inline-start" />
      New
    </Badge>
  ),
}

export const WithIconEnd: Story = {
  render: () => (
    <Badge>
      Verified
      <CheckIcon data-icon="inline-end" />
    </Badge>
  ),
}

export const AsLink: Story = {
  render: () => <Badge render={<a href="#" />}>View details</Badge>,
}

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Badge>Default</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="destructive">Destructive</Badge>
      <Badge variant="success">Success</Badge>
      <Badge variant="warning">Warning</Badge>
      <Badge variant="info">Info</Badge>
      <Badge variant="outline">Outline</Badge>
      <Badge variant="ghost">Ghost</Badge>
      <Badge variant="link">Link</Badge>
    </div>
  ),
}

/** The tags of a person in a narrow column: the badges wrap, 4px apart. */
export const Group: Story = {
  render: () => (
    <div className="w-56">
      <BadgeGroup>
        <Badge variant="outline">champion</Badge>
        <Badge variant="outline">technical</Badge>
        <Badge variant="outline">enterprise-admin</Badge>
        <Badge variant="outline">renewal-2027</Badge>
        <Badge variant="outline">sso</Badge>
      </BadgeGroup>
    </div>
  ),
}

export const InContext: Story = {
  render: () => (
    <div className="flex items-center gap-2 text-sm">
      <span className="font-medium">Backlit Dashboard</span>
      <Badge variant="secondary">Beta</Badge>
    </div>
  ),
}
