import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { fn } from 'storybook/test'

import { Card, CardContent } from '../components/ui/card.tsx'
import { Indicator } from '../components/ui/indicator.tsx'
import {
  SegmentedControl,
  SegmentedControlCount,
  SegmentedControlItem,
} from '../components/ui/segmented_control.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.tsx'
import { jobs, queues } from './screens/fixtures/job_queue.ts'
import { CalendarBlankIcon, EnvelopeIcon, PhoneIcon } from './story_icons.tsx'

const number = new Intl.NumberFormat('en-US')
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

const queue = queues.find((item) => item.name === 'webhooks.stripe.deliver')

if (queue === undefined) {
  throw new Error('The fixtures have no webhooks.stripe.deliver queue.')
}

/** The states of one queue, with the tone each one carries. */
const states = [
  { value: 'waiting', label: 'Waiting', count: queue.waiting, tone: undefined },
  { value: 'active', label: 'Active', count: queue.active, tone: 'info' },
  { value: 'delayed', label: 'Delayed', count: queue.delayed, tone: 'warning' },
  { value: 'failed', label: 'Failed', count: queue.failed, tone: 'danger' },
  { value: 'completed', label: 'Completed', count: queue.completed, tone: 'success' },
] as const

function StateSegments({
  toned = false,
  ...props
}: React.ComponentProps<typeof SegmentedControl> & { toned?: boolean }) {
  return (
    <SegmentedControl aria-label="Job state" defaultValue="failed" {...props}>
      {states.map((state) => (
        <SegmentedControlItem key={state.value} value={state.value}>
          {toned && state.tone !== undefined ? <Indicator tone={state.tone} /> : null}
          {state.label}
          <SegmentedControlCount>
            {state.count >= 100_000 ? compact.format(state.count) : number.format(state.count)}
          </SegmentedControlCount>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}

function JobsTable() {
  return (
    <TableFrame>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Job</TableHead>
            <TableHead>Name</TableHead>
            <TableHead className="text-right">Attempts</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {jobs.slice(0, 4).map((job) => (
            <TableRow key={job.id}>
              <TableCell className="font-mono text-xs">{job.id}</TableCell>
              <TableCell>{job.name}</TableCell>
              <TableCell className="text-right tabular-nums">
                {job.attemptsMade} / {job.attempts}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableFrame>
  )
}

const meta = {
  title: 'UI/Segmented Control',
  component: SegmentedControl,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['default', 'sm'],
    },
    variant: {
      control: 'select',
      options: [undefined, 'fill', 'line'],
    },
  },
  args: {
    onValueChange: fn(),
  },
} satisfies Meta<typeof SegmentedControl>

export default meta
type Story = StoryObj<typeof meta>

/** On the page, outside a card, the row is underlined. */
export const OnThePage: Story = {
  render: (args) => (
    <div className="max-w-3xl">
      <StateSegments {...args} />
    </div>
  ),
}

/**
 * Directly above a table, the segments and the table make one box: the
 * segments on white with a line under them, then the grey header row and
 * the rows. See Compositions / Panel With Table for the box in a panel.
 */
export const AboveATable: Story = {
  render: (args) => (
    <div className="flex max-w-3xl flex-col gap-4">
      <StateSegments {...args} />
      <JobsTable />
    </div>
  ),
}

/**
 * In a panel, the segments take the fill look. The panel content holds them
 * as a block, as the renderer does.
 */
export const InAPanel: Story = {
  render: (args) => (
    <Card className="max-w-3xl">
      <CardContent className="flex flex-col gap-4">
        <StateSegments {...args} />
        <p className="text-muted-foreground">2,417 jobs failed after their last attempt.</p>
      </CardContent>
    </Card>
  ),
}

/**
 * A tone is an indicator in front of the label. The label, the count and the
 * fill keep their colours, so a current segment never reads as an error.
 */
export const WithTones: Story = {
  render: (args) => (
    <div className="flex max-w-3xl flex-col gap-6">
      <StateSegments {...args} toned />
      <div className="flex flex-col gap-4">
        <StateSegments {...args} toned />
        <JobsTable />
      </div>
    </div>
  ),
}

/** An icon in front of the label, for a set of kinds such as the channels of a desk. */
export const WithIcons: Story = {
  render: (args) => {
    const channels = (
      <>
        <SegmentedControlItem value="meetings">
          <CalendarBlankIcon data-icon="inline-start" />
          Meetings
          <SegmentedControlCount>12</SegmentedControlCount>
        </SegmentedControlItem>
        <SegmentedControlItem value="calls">
          <PhoneIcon data-icon="inline-start" />
          Calls
          <SegmentedControlCount>48</SegmentedControlCount>
        </SegmentedControlItem>
        <SegmentedControlItem value="emails">
          <EnvelopeIcon data-icon="inline-start" />
          Emails
          <SegmentedControlCount>1,204</SegmentedControlCount>
        </SegmentedControlItem>
      </>
    )

    return (
      <div className="flex max-w-3xl flex-col gap-6">
        <SegmentedControl {...args} aria-label="Channel" defaultValue="calls">
          {channels}
        </SegmentedControl>
        <Card>
          <CardContent className="flex flex-col gap-4">
            <SegmentedControl {...args} aria-label="Channel" defaultValue="calls">
              {channels}
            </SegmentedControl>
            <p className="text-muted-foreground">48 calls this week.</p>
          </CardContent>
        </Card>
      </div>
    )
  },
}

/** The small size of the fill, for a dense box. The line keeps its own metrics. */
export const Small: Story = {
  args: {
    size: 'sm',
  },
  render: (args) => (
    <div className="flex max-w-3xl flex-col gap-4">
      <StateSegments {...args} />
      <JobsTable />
    </div>
  ),
}

export const Controlled: Story = {
  render: function ControlledStory(args) {
    const [value, setValue] = useState('failed')

    return (
      <div className="flex max-w-3xl flex-col gap-3">
        <StateSegments
          {...args}
          value={value}
          onValueChange={(next) => {
            setValue(next)
            args.onValueChange?.(next)
          }}
        />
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
