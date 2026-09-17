import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { CheckCircleIcon, ClockIcon, ListBulletsIcon, XCircleIcon } from '@phosphor-icons/react'
import { fn } from 'storybook/test'

import { Badge } from '../components/ui/badge.tsx'
import { SegmentedControl, SegmentedControlItem } from '../components/ui/segmented_control.tsx'

const meta = {
  title: 'UI/Segmented Control',
  component: SegmentedControl,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['default', 'sm'],
    },
    variant: {
      control: 'select',
      options: ['default', 'line'],
    },
  },
  args: {
    onValueChange: fn(),
  },
} satisfies Meta<typeof SegmentedControl>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => (
    <SegmentedControl {...args} aria-label="Status" defaultValue="all">
      <SegmentedControlItem value="all">All</SegmentedControlItem>
      <SegmentedControlItem value="active">Active</SegmentedControlItem>
      <SegmentedControlItem value="paused">Paused</SegmentedControlItem>
    </SegmentedControl>
  ),
}

/**
 * The `line` variant fills the width of what holds it, so the rule runs past
 * the last segment. The box here stands for the card that holds it.
 */
export const Line: Story = {
  args: {
    variant: 'line',
  },
  render: (args) => (
    <div className="w-[480px]">
      <SegmentedControl {...args} aria-label="Status" defaultValue="all">
        <SegmentedControlItem value="all">
          All
          <Badge variant="secondary">24</Badge>
        </SegmentedControlItem>
        <SegmentedControlItem value="active">
          Active
          <Badge variant="secondary">18</Badge>
        </SegmentedControlItem>
        <SegmentedControlItem value="paused">
          Paused
          <Badge variant="secondary">6</Badge>
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
  ),
}

export const Sizes: Story = {
  render: (args) => (
    <div className="flex flex-col items-start gap-4">
      <SegmentedControl {...args} aria-label="Status, default size" defaultValue="all">
        <SegmentedControlItem value="all">All</SegmentedControlItem>
        <SegmentedControlItem value="active">Active</SegmentedControlItem>
        <SegmentedControlItem value="paused">Paused</SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl {...args} aria-label="Status, small size" defaultValue="all" size="sm">
        <SegmentedControlItem value="all">All</SegmentedControlItem>
        <SegmentedControlItem value="active">Active</SegmentedControlItem>
        <SegmentedControlItem value="paused">Paused</SegmentedControlItem>
      </SegmentedControl>
    </div>
  ),
}

/**
 * The indicator is any child that carries `data-icon="inline-start"`. The
 * segment gives it its size, the same way the button does.
 */
export const WithIndicator: Story = {
  render: (args) => (
    <SegmentedControl {...args} aria-label="Status" defaultValue="all">
      <SegmentedControlItem value="all">
        <ListBulletsIcon data-icon="inline-start" />
        All
      </SegmentedControlItem>
      <SegmentedControlItem value="active">
        <CheckCircleIcon data-icon="inline-start" />
        Active
      </SegmentedControlItem>
      <SegmentedControlItem value="failed">
        <XCircleIcon data-icon="inline-start" />
        Failed
      </SegmentedControlItem>
    </SegmentedControl>
  ),
}

/**
 * A count is composed, not a part of the component. Plain text suits a
 * standing number, and the segment sets the size of a `Badge`.
 */
export const WithCounts: Story = {
  render: (args) => (
    <div className="flex flex-col items-start gap-4">
      <SegmentedControl {...args} aria-label="Status, text counts" defaultValue="all">
        <SegmentedControlItem value="all">
          All
          <span className="text-muted-foreground tabular-nums">128</span>
        </SegmentedControlItem>
        <SegmentedControlItem value="active">
          Active
          <span className="text-muted-foreground tabular-nums">42</span>
        </SegmentedControlItem>
        <SegmentedControlItem value="paused">
          Paused
          <span className="text-muted-foreground tabular-nums">6</span>
        </SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl {...args} aria-label="Status, badge counts" defaultValue="all">
        <SegmentedControlItem value="all">
          All
          <Badge variant="secondary">128</Badge>
        </SegmentedControlItem>
        <SegmentedControlItem value="active">
          Active
          <Badge variant="secondary">42</Badge>
        </SegmentedControlItem>
        <SegmentedControlItem value="paused">
          Paused
          <Badge variant="secondary">6</Badge>
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
  ),
}

/**
 * The count carries meaning through the badge variants the system already
 * has, so the segmented control needs no colour vocabulary of its own.
 */
export const SemanticCounts: Story = {
  render: (args) => (
    <SegmentedControl {...args} aria-label="Runs" defaultValue="all">
      <SegmentedControlItem value="all">
        All
        <Badge variant="secondary">128</Badge>
      </SegmentedControlItem>
      <SegmentedControlItem value="succeeded">
        Succeeded
        <Badge variant="success">96</Badge>
      </SegmentedControlItem>
      <SegmentedControlItem value="delayed">
        Delayed
        <Badge variant="warning">24</Badge>
      </SegmentedControlItem>
      <SegmentedControlItem value="failed">
        Failed
        <Badge variant="destructive">8</Badge>
      </SegmentedControlItem>
    </SegmentedControl>
  ),
}

/**
 * The whole thing together: an indicator, the text, and a count in its tone.
 * This is the shape the segments block needs — the `line` variant at the small
 * size, above the table it filters. The box stands for the card that holds it.
 */
export const Segments: Story = {
  args: {
    variant: 'line',
  },
  render: (args) => (
    <div className="w-[480px]">
      <SegmentedControl {...args} aria-label="Subscribers" defaultValue="all" size="sm">
        <SegmentedControlItem value="all">
          <ListBulletsIcon data-icon="inline-start" />
          All
          <Badge variant="secondary">4,120</Badge>
        </SegmentedControlItem>
        <SegmentedControlItem value="active">
          <CheckCircleIcon data-icon="inline-start" />
          Active
          <Badge variant="success">3,880</Badge>
        </SegmentedControlItem>
        <SegmentedControlItem value="pending">
          <ClockIcon data-icon="inline-start" />
          Pending
          <Badge variant="warning">184</Badge>
        </SegmentedControlItem>
        <SegmentedControlItem value="bounced">
          <XCircleIcon data-icon="inline-start" />
          Bounced
          <Badge variant="destructive">56</Badge>
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
  ),
}

export const Controlled: Story = {
  render: function ControlledStory(args) {
    const [value, setValue] = useState('active')

    return (
      <div className="flex flex-col items-start gap-3">
        <SegmentedControl
          {...args}
          aria-label="Status"
          value={value}
          onValueChange={(next) => {
            setValue(next)
            args.onValueChange?.(next)
          }}
        >
          <SegmentedControlItem value="all">All</SegmentedControlItem>
          <SegmentedControlItem value="active">Active</SegmentedControlItem>
          <SegmentedControlItem value="paused">Paused</SegmentedControlItem>
        </SegmentedControl>
        <p className="text-sm text-muted-foreground">
          The current segment is <span className="font-medium text-foreground">{value}</span>.
        </p>
      </div>
    )
  },
}

export const Disabled: Story = {
  render: (args) => (
    <SegmentedControl {...args} aria-label="Status" defaultValue="all">
      <SegmentedControlItem value="all">All</SegmentedControlItem>
      <SegmentedControlItem value="active">Active</SegmentedControlItem>
      <SegmentedControlItem value="paused" disabled>
        Paused
      </SegmentedControlItem>
    </SegmentedControl>
  ),
}
