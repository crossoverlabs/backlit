import type { Meta, StoryObj } from '@storybook/react-vite'
import { GearIcon, MagnifyingGlassIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react'
import { fn } from 'storybook/test'

import { Button } from '../components/ui/button.tsx'

const meta = {
  title: 'UI/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: [
        'default',
        'outline',
        'secondary',
        'primary',
        'ghost',
        'destructive',
        'destructive-outline',
        'link',
      ],
    },
    size: {
      control: 'select',
      options: ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'],
    },
    disabled: {
      control: 'boolean',
    },
    loading: {
      control: 'boolean',
    },
  },
  args: {
    children: 'Button',
    onClick: fn(),
  },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Outline: Story = {
  args: {
    variant: 'outline',
  },
}

export const Secondary: Story = {
  args: {
    variant: 'secondary',
  },
}

export const Primary: Story = {
  args: {
    variant: 'primary',
  },
}

export const Ghost: Story = {
  args: {
    variant: 'ghost',
  },
}

export const Destructive: Story = {
  args: {
    variant: 'destructive',
    children: 'Delete account',
  },
}

export const DestructiveOutline: Story = {
  args: {
    variant: 'destructive-outline',
    children: 'Delete account',
  },
}

export const Link: Story = {
  args: {
    variant: 'link',
  },
}

export const Small: Story = {
  args: {
    size: 'sm',
  },
}

export const Large: Story = {
  args: {
    size: 'lg',
  },
}

export const Disabled: Story = {
  args: {
    disabled: true,
  },
}

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Button variant="default">Default</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="primary">Primary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="destructive-outline">Destructive Outline</Button>
      <Button variant="link">Link</Button>
    </div>
  ),
}

export const AllSizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="xs">Extra Small</Button>
      <Button size="sm">Small</Button>
      <Button size="default">Default</Button>
      <Button size="lg">Large</Button>
    </div>
  ),
}

export const IconButton: Story = {
  render: () => (
    <Button size="icon" aria-label="Add item">
      <PlusIcon />
    </Button>
  ),
}

export const IconButtonSizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="icon-xs" aria-label="Add item">
        <PlusIcon />
      </Button>
      <Button size="icon-sm" aria-label="Add item">
        <PlusIcon />
      </Button>
      <Button size="icon" aria-label="Add item">
        <PlusIcon />
      </Button>
      <Button size="icon-lg" aria-label="Add item">
        <PlusIcon />
      </Button>
    </div>
  ),
}

export const IconButtonVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="icon" variant="default" aria-label="Add item">
        <PlusIcon />
      </Button>
      <Button size="icon" variant="outline" aria-label="Search">
        <MagnifyingGlassIcon />
      </Button>
      <Button size="icon" variant="secondary" aria-label="Settings">
        <GearIcon />
      </Button>
      <Button size="icon" variant="ghost" aria-label="Settings">
        <GearIcon />
      </Button>
      <Button size="icon" variant="destructive" aria-label="Delete">
        <TrashIcon />
      </Button>
    </div>
  ),
}

export const WithIcon: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Button>
        <PlusIcon data-icon="inline-start" />
        Add item
      </Button>
      <Button variant="outline">
        <MagnifyingGlassIcon data-icon="inline-end" />
        Search
      </Button>
      <Button variant="destructive">
        Delete
        <TrashIcon data-icon="inline-start" />
      </Button>
    </div>
  ),
}

export const Loading: Story = {
  args: {
    loading: true,
  },
}

/**
 * The button keeps its width while it loads, because the label stays in place
 * and turns transparent. Each variant gives the spinner its own colour.
 */
export const LoadingVariants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Button loading variant="default">
        Default
      </Button>
      <Button loading variant="outline">
        Outline
      </Button>
      <Button loading variant="secondary">
        Secondary
      </Button>
      <Button loading variant="primary">
        Primary
      </Button>
      <Button loading variant="ghost">
        Ghost
      </Button>
      <Button loading variant="destructive">
        Destructive
      </Button>
      <Button loading variant="destructive-outline">
        Destructive Outline
      </Button>
      <Button loading variant="link">
        Link
      </Button>
    </div>
  ),
}

export const LoadingSizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button loading size="xs">
        Extra Small
      </Button>
      <Button loading size="sm">
        Small
      </Button>
      <Button loading size="default">
        Default
      </Button>
      <Button loading size="lg">
        Large
      </Button>
      <Button loading size="icon" aria-label="Add item">
        <PlusIcon />
      </Button>
    </div>
  ),
}
