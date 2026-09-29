import type { Meta, StoryObj } from '@storybook/react-vite'

import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert.tsx'
import { Badge } from '../components/ui/badge.tsx'
import { Button } from '../components/ui/button.tsx'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/card.tsx'
import { Indicator } from '../components/ui/indicator.tsx'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '../components/ui/pagination.tsx'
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
import { InfoIcon } from './story_icons.tsx'

const number = new Intl.NumberFormat('en-US')
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

const queue = queues.find((item) => item.name === 'webhooks.stripe.deliver')

if (queue === undefined) {
  throw new Error('The fixtures have no webhooks.stripe.deliver queue.')
}

const states = [
  { value: 'waiting', label: 'Waiting', count: queue.waiting, tone: undefined },
  { value: 'active', label: 'Active', count: queue.active, tone: 'info' },
  { value: 'delayed', label: 'Delayed', count: queue.delayed, tone: 'warning' },
  { value: 'failed', label: 'Failed', count: queue.failed, tone: 'danger' },
  { value: 'completed', label: 'Completed', count: queue.completed, tone: 'success' },
] as const

const stateBadge = {
  'failed': 'destructive',
  'completed': 'success',
  'active': 'info',
  'delayed': 'warning',
  'waiting': 'secondary',
  'waiting-children': 'secondary',
  'prioritized': 'secondary',
  'paused': 'secondary',
  'stalled': 'warning',
} as const

/* The blocks of a panel, as the renderer draws them: each is one child of
   the content, in the order the view declares. */

function StateSegments() {
  return (
    <SegmentedControl aria-label="Job state" defaultValue="failed">
      {states.map((state) => (
        <SegmentedControlItem key={state.value} value={state.value}>
          {state.tone === undefined ? null : <Indicator tone={state.tone} />}
          {state.label}
          <SegmentedControlCount>
            {state.count >= 100_000 ? compact.format(state.count) : number.format(state.count)}
          </SegmentedControlCount>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}

function RetentionCallout() {
  return (
    <Alert variant="info">
      <InfoIcon />
      <AlertTitle>Completed jobs are kept for 24 hours</AlertTitle>
      <AlertDescription>
        Failed jobs are kept for 7 days. Older jobs are removed and do not show here.
      </AlertDescription>
    </Alert>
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
            <TableHead>State</TableHead>
            <TableHead className="text-right">Attempts</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {jobs.slice(0, 4).map((job) => (
            <TableRow key={job.id}>
              <TableCell className="font-mono text-xs">{job.id}</TableCell>
              <TableCell>{job.name}</TableCell>
              <TableCell>
                <Badge variant={stateBadge[job.state]}>{job.state}</Badge>
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {job.attemptsMade} / {job.attempts}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex min-h-8 items-center text-xs text-muted-foreground tabular-nums">
          1–4 of {number.format(queue?.failed ?? 0)}
        </p>
        <Pagination className="mx-0 w-auto justify-end">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                aria-disabled
                className="pointer-events-none opacity-50"
              />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#" isActive>
                1
              </PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#">2</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="#" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </TableFrame>
  )
}

function JobsHeader() {
  return (
    <CardHeader>
      <CardTitle>Jobs</CardTitle>
      <CardDescription>webhooks.stripe.deliver</CardDescription>
      <CardAction>
        <Button size="sm" variant="outline">
          Retry failed
        </Button>
      </CardAction>
    </CardHeader>
  )
}

/**
 * The panel as the renderer draws it: an optional title, then one content
 * that holds the blocks in order. Each story shows it without a title and
 * with one.
 */
function Panels({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <Card>
        <CardContent className="flex flex-col gap-4">{children}</CardContent>
      </Card>
      <Card>
        <JobsHeader />
        <CardContent className="flex flex-col gap-4">{children}</CardContent>
      </Card>
    </div>
  )
}

const meta = {
  title: 'Compositions/Panel With Table',
  parameters: {
    layout: 'padded',
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** A table alone. The rule for a table alone fits it to the card. */
export const TableOnly: Story = {
  render: () => (
    <Panels>
      <JobsTable />
    </Panels>
  ),
}

/** A callout and a table. No rule applies: the content keeps its surface and padding. */
export const CalloutAndTable: Story = {
  render: () => (
    <Panels>
      <RetentionCallout />
      <JobsTable />
    </Panels>
  ),
}

/**
 * Segments and a table. The two make one box; as the only content, the box
 * is the surface of the card.
 */
export const SegmentsAndTable: Story = {
  render: () => (
    <Panels>
      <StateSegments />
      <JobsTable />
    </Panels>
  ),
}

/** A callout, then segments and a table. The segments and the table still make one box. */
export const CalloutSegmentsAndTable: Story = {
  render: () => (
    <Panels>
      <RetentionCallout />
      <StateSegments />
      <JobsTable />
    </Panels>
  ),
}

/**
 * Segments and a table on the page, outside a card, stacked 16px apart as the
 * renderer stacks blocks. The box is the same.
 */
export const SegmentsAndTableOnThePage: Story = {
  render: () => (
    <div className="flex max-w-4xl flex-col gap-4">
      <StateSegments />
      <JobsTable />
    </div>
  ),
}
