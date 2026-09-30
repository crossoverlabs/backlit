import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { Badge } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { CategoryBar } from '../../components/ui/category_bar.tsx'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../../components/ui/empty.tsx'
import { FilterBar, FilterClearAll } from '../../components/ui/filter_bar.tsx'
import { Indicator } from '../../components/ui/indicator.tsx'
import { RelativeTime } from '../../components/ui/relative_time.tsx'
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
  PageHeaderTitle,
} from '../../components/ui/page_header.tsx'
import {
  SegmentedControl,
  SegmentedControlCount,
  SegmentedControlItem,
} from '../../components/ui/segmented_control.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableCellDescription,
  TableCellEmpty,
  TableCellTitle,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.tsx'
import { ListBulletsIcon } from '../story_icons.tsx'
import { manyQueues, NOW, queues, type Queue } from './fixtures/job_queue.ts'
import { formatCount } from './format.ts'
import { health, PAGE_SIZE, TablePages, TextFilter, ToggleFilter } from './job_queue_parts.tsx'
import { JobQueueShell } from './job_queue_shell.tsx'

/*
 * Screen 2 of the job queue product: the list of queues (P1). The study
 * (C25) takes the table from Trigger.dev and the stacked state bar and the
 * health badges from bull-board. Cards do not scale to 140 queues, so the
 * list is a table.
 */

/** A queue needs attention when it cannot run, is limited, or failed in the last hour. */
function needsAttention(queue: Queue): boolean {
  if (queue.state === 'no-workers' || queue.state === 'rate-limited') {
    return true
  }
  return (
    queue.lastFailureAt !== null && Date.parse(NOW) - Date.parse(queue.lastFailureAt) < 3_600_000
  )
}

const segments = [
  { value: 'all', label: 'All', test: () => true, tone: undefined },
  { value: 'attention', label: 'Needs attention', test: needsAttention, tone: 'danger' },
  {
    value: 'paused',
    label: 'Paused',
    test: (queue: Queue) => queue.state === 'paused',
    tone: undefined,
  },
] as const

type Segment = (typeof segments)[number]['value']

type SortColumn = 'name' | 'throughputPerMinute' | 'oldestWaitingAt' | 'workers'

type Sort = { column: SortColumn; direction: 'asc' | 'desc' }

function compare(first: Queue, second: Queue, column: SortColumn): number {
  if (column === 'name') {
    return first.name.localeCompare(second.name)
  }
  if (column === 'oldestWaitingAt') {
    // The oldest time is the longest wait, so it sorts as the largest value.
    const age = (queue: Queue) =>
      queue.oldestWaitingAt === null ? 0 : Date.parse(NOW) - Date.parse(queue.oldestWaitingAt)
    return age(first) - age(second)
  }
  return first[column] - second[column]
}

/* Cells */

function Count({ value }: { value: number }) {
  return (
    <span className={value === 0 ? 'text-muted-foreground' : undefined}>{formatCount(value)}</span>
  )
}

/**
 * The jobs of the queue by state. The colours are the state colours of the
 * study: waiting amber, active blue, delayed violet, failed red. The bar has
 * no legend in a cell, so the counts show on hover and on focus.
 */
function StateBar({ queue }: { queue: Queue }) {
  return (
    <CategoryBar
      className="w-40"
      values={[queue.waiting, queue.active, queue.delayed, queue.failed]}
      categories={['Waiting', 'Active', 'Delayed', 'Failed']}
      colors={[4, 1, 7, 8]}
      valueFormatter={formatCount}
      showLabels={false}
      showLegend={false}
      showTooltip
    />
  )
}

function QueueRow({ queue }: { queue: Queue }) {
  return (
    <TableRow>
      <TableCell sticky>
        <TableCellTitle render={<a href="#" />}>{queue.name}</TableCellTitle>
        <TableCellDescription>{queue.description ?? 'No description'}</TableCellDescription>
      </TableCell>
      <TableCell>
        <Badge variant={health[queue.state].variant}>{health[queue.state].label}</Badge>
      </TableCell>
      <TableCell>
        <StateBar queue={queue} />
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {queue.throughputPerMinute === 0 ? (
          <span className="text-muted-foreground">0/min</span>
        ) : (
          `${formatCount(queue.throughputPerMinute)}/min`
        )}
      </TableCell>
      <TableCell>
        {queue.oldestWaitingAt === null ? (
          <TableCellEmpty>—</TableCellEmpty>
        ) : (
          // A job that waits 10 minutes is a warning, and one that waits an hour is a danger.
          <RelativeTime
            value={queue.oldestWaitingAt}
            variant="age"
            warnAfter={600}
            dangerAfter={3_600}
            now={NOW}
            timeZone="UTC"
          />
        )}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        <Count value={queue.workers} />
      </TableCell>
    </TableRow>
  )
}

/* The page */

function QueuesHeader() {
  return (
    <PageHeader>
      <PageHeaderHeading>
        <PageHeaderTitle>Queues</PageHeaderTitle>
      </PageHeaderHeading>
      <PageHeaderDescription>Every queue on redis-prod-eu-1.</PageHeaderDescription>
      <PageHeaderActions>
        <Button>Add job</Button>
      </PageHeaderActions>
    </PageHeader>
  )
}

function QueuesPage({ data }: { data: Queue[] }) {
  const [segment, setSegment] = React.useState<Segment>('all')
  const [name, setName] = React.useState('')
  const [hasFailed, setHasFailed] = React.useState(false)
  const [noWorkers, setNoWorkers] = React.useState(false)
  const [sort, setSort] = React.useState<Sort>({ column: 'name', direction: 'asc' })
  const [page, setPage] = React.useState(1)

  const filtered = data.filter(
    (queue) =>
      queue.name.toLowerCase().includes(name.toLowerCase()) &&
      (!hasFailed || queue.failed > 0) &&
      (!noWorkers || queue.workers === 0)
  )
  const test = segments.find((item) => item.value === segment)?.test ?? (() => true)
  const rows = filtered
    .filter(test)
    .toSorted(
      (first, second) => compare(first, second, sort.column) * (sort.direction === 'asc' ? 1 : -1)
    )
  const pages = Math.max(Math.ceil(rows.length / PAGE_SIZE), 1)
  const current = Math.min(page, pages)
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const applied = name !== '' || hasFailed || noWorkers

  function head(column: SortColumn) {
    return {
      sortable: true,
      sortDirection: sort.column === column ? sort.direction : false,
      onSort: () => {
        setPage(1)
        setSort(
          sort.column === column
            ? { column, direction: sort.direction === 'asc' ? 'desc' : 'asc' }
            : { column, direction: column === 'name' ? 'asc' : 'desc' }
        )
      },
    } as const
  }

  function clearFilters() {
    setName('')
    setHasFailed(false)
    setNoWorkers(false)
    setPage(1)
  }

  return (
    <>
      <QueuesHeader />
      <SegmentedControl
        aria-label="Health"
        value={segment}
        onValueChange={(value) => {
          setSegment(value as Segment)
          setPage(1)
        }}
      >
        {segments.map((item) => (
          <SegmentedControlItem key={item.value} value={item.value}>
            {item.tone === undefined ? null : <Indicator tone={item.tone} />}
            {item.label}
            <SegmentedControlCount>
              {formatCount(filtered.filter(item.test).length)}
            </SegmentedControlCount>
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <FilterBar>
        <TextFilter
          label="Name"
          placeholder="webhooks"
          value={name}
          onChange={(value) => {
            setName(value)
            setPage(1)
          }}
        />
        <ToggleFilter label="Has failed jobs" value={hasFailed} onChange={setHasFailed} />
        <ToggleFilter label="No workers" value={noWorkers} onChange={setNoWorkers} />
        {applied ? <FilterClearAll onClick={clearFilters} /> : null}
      </FilterBar>
      <TableFrame>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead sticky {...head('name')}>
                Queue
              </TableHead>
              <TableHead>Health</TableHead>
              <TableHead>Jobs</TableHead>
              <TableHead className="text-right" {...head('throughputPerMinute')}>
                Throughput
              </TableHead>
              <TableHead {...head('oldestWaitingAt')}>Oldest waiting</TableHead>
              <TableHead className="text-right" {...head('workers')}>
                Workers
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <Empty>
                    <EmptyHeader>
                      <EmptyTitle>No queues match</EmptyTitle>
                      <EmptyDescription>
                        No queue matches the filters in this segment.
                      </EmptyDescription>
                    </EmptyHeader>
                    {applied ? (
                      <EmptyContent>
                        <Button variant="outline" size="sm" onClick={clearFilters}>
                          Clear filters
                        </Button>
                      </EmptyContent>
                    ) : null}
                  </Empty>
                </TableCell>
              </TableRow>
            ) : (
              visible.map((queue) => <QueueRow key={queue.name} queue={queue} />)
            )}
          </TableBody>
        </Table>
        <TablePages page={current} total={rows.length} noun="queues" onPage={setPage} />
      </TableFrame>
    </>
  )
}

const meta = {
  title: 'Screens/Job Queue/Queues',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/**
 * No queue exists yet. BullMQ makes a queue when the first job is added to
 * it, so the page tells how to add one and has no segments, filters or table.
 */
export const FirstRun: Story = {
  render: () => (
    <JobQueueShell page="queues" crumbs={[{ label: 'Queues' }]}>
      <QueuesHeader />
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ListBulletsIcon />
          </EmptyMedia>
          <EmptyTitle>No queues yet</EmptyTitle>
          <EmptyDescription>
            A queue shows here when your app adds the first job to it, or when a worker connects to
            it.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button>Add job</Button>
        </EmptyContent>
      </Empty>
    </JobQueueShell>
  ),
}

/** Ten queues of a usual product: most run, one is paused, one has no workers. */
export const Usual: Story = {
  render: () => (
    <JobQueueShell page="queues" crumbs={[{ label: 'Queues' }]}>
      <QueuesPage data={queues} />
    </JobQueueShell>
  ),
}

/** 140 queues, one for each tenant and each kind of work, with long names and 25 on a page. */
export const Extreme: Story = {
  render: () => (
    <JobQueueShell page="queues" crumbs={[{ label: 'Queues' }]}>
      <QueuesPage data={manyQueues()} />
    </JobQueueShell>
  ),
}
