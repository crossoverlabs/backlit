import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { Badge } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { Card, CardContent } from '../../components/ui/card.tsx'
import { Checkbox } from '../../components/ui/checkbox.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown_menu.tsx'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '../../components/ui/empty.tsx'
import { FilterBar, FilterClearAll } from '../../components/ui/filter_bar.tsx'
import { Grid } from '../../components/ui/grid.tsx'
import { Indicator } from '../../components/ui/indicator.tsx'
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
  PageHeaderTitle,
} from '../../components/ui/page_header.tsx'
import { Progress, ProgressIndicator, ProgressTrack } from '../../components/ui/progress.tsx'
import {
  SegmentedControl,
  SegmentedControlCount,
  SegmentedControlItem,
} from '../../components/ui/segmented_control.tsx'
import { Section, SectionContent } from '../../components/ui/section.tsx'
import { SelectionBar } from '../../components/ui/selection_bar.tsx'
import { SparkAreaChart } from '../../components/ui/spark_chart.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableSelectionCell,
  TableSelectionHead,
  TableCellDescription,
  TableCellEmpty,
  TableCellTitle,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.tsx'
import {
  Widget,
  WidgetChange,
  WidgetFootnote,
  WidgetLabel,
  WidgetMeasure,
  WidgetValue,
} from '../../components/ui/widget.tsx'
import { Icon } from '../../icons/registry.tsx'
import {
  jobSchedulers,
  manyJobs,
  NOW,
  queues,
  throughputByHour,
  type Job,
  type Queue,
} from './fixtures/job_queue.ts'
import { formatCount, formatDuration } from './format.ts'
import {
  health,
  PAGE_SIZE,
  TablePages,
  TextFilter,
  TimeCell,
  ToggleFilter,
} from './job_queue_parts.tsx'
import { JobQueueShell } from './job_queue_shell.tsx'

/*
 * Screen 3 of the job queue product: one queue (P1). It is one page with no
 * page tabs, as in bull-board: the metrics are cards above the jobs, and the
 * schedulers and the workers are global pages that the header links to,
 * filtered to the queue. A BullMQ job is in one state, so the state segments
 * sit on the jobs table as one box, and each state shows its own columns.
 */

type State = 'waiting' | 'active' | 'delayed' | 'failed' | 'completed'

/** The states in the order of a job's life. The hues match the state bar of the Queues screen. */
const states: { value: State; label: string; hue: number; count: (queue: Queue) => number }[] = [
  { value: 'waiting', label: 'Waiting', hue: 4, count: (queue) => queue.waiting },
  { value: 'active', label: 'Active', hue: 1, count: (queue) => queue.active },
  { value: 'delayed', label: 'Delayed', hue: 7, count: (queue) => queue.delayed },
  { value: 'failed', label: 'Failed', hue: 8, count: (queue) => queue.failed },
  { value: 'completed', label: 'Completed', hue: 3, count: (queue) => queue.completed },
]

/* Columns: each state shows the columns that mean something for it. */

type Column = { label: string; end?: boolean; cell: (job: Job) => React.ReactNode }

const jobColumn: Column = {
  label: 'Job',
  cell: (job) => (
    <>
      <TableCellTitle render={<a href="#" />}>{job.name}</TableCellTitle>
      <TableCellDescription className="font-mono">{job.id}</TableCellDescription>
    </>
  ),
}

const attemptsColumn: Column = {
  label: 'Attempts',
  end: true,
  cell: (job) => `${job.attemptsMade} / ${job.attempts}`,
}

const durationColumn: Column = {
  label: 'Duration',
  end: true,
  cell: (job) =>
    job.durationMs === null ? <TableCellEmpty>—</TableCellEmpty> : formatDuration(job.durationMs),
}

const columns: Record<State, Column[]> = {
  waiting: [
    jobColumn,
    { label: 'Created', cell: (job) => <TimeCell iso={job.createdAt} /> },
    {
      label: 'Waited',
      end: true,
      cell: (job) => formatDuration(Date.parse(NOW) - Date.parse(job.createdAt)),
    },
    attemptsColumn,
  ],
  active: [
    jobColumn,
    {
      label: 'Progress',
      cell: (job) => (
        <div className="flex items-center gap-2">
          <Progress
            value={job.progress ?? 0}
            className="w-24"
            aria-label={`Job ${job.id} progress`}
          >
            <ProgressTrack>
              <ProgressIndicator />
            </ProgressTrack>
          </Progress>
          <span className="w-9 text-right text-muted-foreground tabular-nums">
            {job.progress ?? 0}%
          </span>
        </div>
      ),
    },
    { label: 'Started', cell: (job) => <TimeCell iso={job.processedAt} /> },
    {
      label: 'Worker',
      cell: (job) =>
        job.worker === null ? (
          <TableCellEmpty>—</TableCellEmpty>
        ) : (
          <span className="font-mono text-xs">{job.worker}</span>
        ),
    },
    attemptsColumn,
  ],
  delayed: [
    jobColumn,
    { label: 'Runs', cell: (job) => <TimeCell iso={job.delayUntil} /> },
    { label: 'Created', cell: (job) => <TimeCell iso={job.createdAt} /> },
    attemptsColumn,
  ],
  failed: [
    jobColumn,
    {
      label: 'Failed reason',
      cell: (job) => <TableCellDescription>{job.failedReason}</TableCellDescription>,
    },
    { label: 'Failed', cell: (job) => <TimeCell iso={job.finishedAt} /> },
    attemptsColumn,
    durationColumn,
  ],
  completed: [
    jobColumn,
    { label: 'Finished', cell: (job) => <TimeCell iso={job.finishedAt} /> },
    durationColumn,
    attemptsColumn,
  ],
}

/*
 * The actions of each state: on the selected jobs and on one row
 * (`selected`, then the `destructive` one), and on all jobs in the state
 * (`all`). Active jobs run on a worker, so they have no actions and no
 * selection.
 */
const actions: Record<
  State,
  { selected: string[]; all: string | null; destructive: string | null }
> = {
  waiting: { selected: ['Promote'], all: null, destructive: 'Remove' },
  active: { selected: [], all: null, destructive: null },
  delayed: { selected: ['Promote'], all: 'Promote all', destructive: 'Remove' },
  failed: { selected: ['Retry'], all: 'Retry all', destructive: 'Remove' },
  completed: { selected: ['Retry'], all: 'Clean all', destructive: 'Remove' },
}

/* Metrics */

type Metric = {
  label: string
  description: string
  value: string
  change: string | null
  tone: 'good' | 'bad' | 'neutral'
  /** The time that the value covers. */
  period: string
  /** The same metric for each hour of the last 24 hours, and the text of a value. */
  spark: { data: Record<string, string | number>[]; format: (value: number) => string } | null
}

/** The hour that a point covers, such as "14:00". */
function hourLabel(iso: string): string {
  return `${String(new Date(iso).getUTCHours()).padStart(2, '0')}:00`
}

/*
 * The hourly series of a queue. The fixture has the hourly shape of the
 * whole product, so each series takes that shape around the value of the
 * queue: throughput per minute, and the failure rate in percent.
 */
function hourlyOf(queue: Queue, failureRate: number) {
  const completedMean =
    throughputByHour.reduce((sum, point) => sum + point.completed, 0) / throughputByHour.length
  const ratios = throughputByHour.map((point) => point.failed / (point.completed + point.failed))
  const ratioMean = ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length

  return {
    throughput: throughputByHour.map((point) => ({
      hour: hourLabel(point.hour),
      Throughput: Math.round((queue.throughputPerMinute * point.completed) / completedMean),
    })),
    failureRate: throughputByHour.map((point, index) => ({
      'hour': hourLabel(point.hour),
      'Failure rate': Number((((ratios[index] ?? 0) / ratioMean) * failureRate).toFixed(1)),
    })),
  }
}

function MetricCard({ metric }: { metric: Metric }) {
  return (
    <Card>
      <CardContent>
        <Widget>
          <WidgetLabel description={metric.description}>{metric.label}</WidgetLabel>
          <WidgetMeasure>
            <WidgetValue>{metric.value}</WidgetValue>
            {metric.change === null ? null : (
              <WidgetChange tone={metric.tone}>{metric.change}</WidgetChange>
            )}
            {metric.spark === null ? null : (
              <SparkAreaChart
                data={metric.spark.data}
                index="hour"
                categories={[metric.label]}
                fill="none"
                showTooltip
                valueFormatter={metric.spark.format}
              />
            )}
          </WidgetMeasure>
          <WidgetFootnote>{metric.period}</WidgetFootnote>
        </Widget>
      </CardContent>
    </Card>
  )
}

/* The header */

function QueueHeader({ queue }: { queue: Queue }) {
  const schedulers = jobSchedulers.filter((scheduler) => scheduler.queue === queue.name).length

  return (
    <PageHeader>
      <PageHeaderHeading>
        <PageHeaderTitle className="break-all">{queue.name}</PageHeaderTitle>
        <Badge variant={health[queue.state].variant}>{health[queue.state].label}</Badge>
      </PageHeaderHeading>
      <PageHeaderDescription>
        {queue.description ?? 'No description'}
        {' · '}
        <a href="#" className="text-foreground hover:underline">
          {queue.workers === 1 ? '1 worker' : `${queue.workers} workers`}
        </a>
        {' · '}
        {schedulers === 0 ? (
          'No schedulers'
        ) : (
          <a href="#" className="text-foreground hover:underline">
            {schedulers === 1 ? '1 scheduler' : `${schedulers} schedulers`}
          </a>
        )}
        {` · Concurrency ${queue.concurrency}`}
      </PageHeaderDescription>
      <PageHeaderActions>
        <Button variant="outline">{queue.state === 'paused' ? 'Resume' : 'Pause'}</Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="outline" size="icon" aria-label="More queue actions" />}
          >
            <Icon name="more" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto min-w-44">
            <DropdownMenuItem>Settings</DropdownMenuItem>
            <DropdownMenuItem>Drain waiting jobs</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">Obliterate queue</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button>Add job</Button>
      </PageHeaderActions>
    </PageHeader>
  )
}

/* The jobs */

function RowMenu({ job, state }: { job: Job; state: State }) {
  const { selected, destructive } = actions[state]
  if (selected.length === 0 && destructive === null) {
    return null
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for job ${job.id}`} />}
      >
        <Icon name="more" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-36">
        {selected.map((item) => (
          <DropdownMenuItem key={item}>{item}</DropdownMenuItem>
        ))}
        {destructive === null ? null : (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">{destructive}</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Jobs({
  queue,
  jobs,
  initialState,
  initialSelection,
}: {
  queue: Queue
  jobs: Job[]
  initialState: State
  initialSelection: number
}) {
  const [state, setState] = React.useState<State>(initialState)
  const [name, setName] = React.useState('')
  const [retried, setRetried] = React.useState(false)
  const [page, setPage] = React.useState(1)
  const [selected, setSelected] = React.useState<Set<string>>(
    () =>
      new Set(
        jobs
          .filter((job) => job.state === initialState)
          .slice(0, initialSelection)
          .map((job) => job.id)
      )
  )
  const [allSelected, setAllSelected] = React.useState(false)

  const current = states.find((item) => item.value === state)
  const count = current?.count(queue) ?? 0
  const noun = current?.label.toLowerCase() ?? ''
  const applied = name !== '' || retried
  const rows = jobs
    .filter((job) => job.state === state)
    .slice(0, count)
    .filter(
      (job) =>
        (name === '' || job.name.includes(name) || job.id.includes(name)) &&
        (!retried || job.attemptsMade > 1)
    )
  // With no filter, the state holds all the jobs that the queue counts, on
  // more pages than the fixture has rows for.
  const total = applied ? rows.length : count
  const visible = rows.slice(0, PAGE_SIZE)
  const stateActions = actions[state]
  const selectable = stateActions.selected.length > 0
  const pageSelected = visible.length > 0 && visible.every((job) => selected.has(job.id))
  const selecting = selected.size > 0 || allSelected
  const cells = columns[state]
  // The columns after the checkbox: the cells of the state and the row menu.
  const span = cells.length + 1

  function clearSelection() {
    setSelected(new Set())
    setAllSelected(false)
  }

  function toggle(id: string, checked: boolean) {
    const next = new Set(selected)
    if (checked) {
      next.add(id)
    } else {
      next.delete(id)
    }
    setAllSelected(false)
    setSelected(next)
  }

  return (
    <Section>
      <SectionContent>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <FilterBar className="min-w-0 flex-1">
            <TextFilter
              label="Name or id"
              placeholder="deliver-event"
              value={name}
              onChange={setName}
            />
            <ToggleFilter label="Retried" value={retried} onChange={setRetried} />
            {applied ? (
              <FilterClearAll
                onClick={() => {
                  setName('')
                  setRetried(false)
                }}
              />
            ) : null}
          </FilterBar>
          {stateActions.all === null || count === 0 ? null : (
            <Button variant={state === 'completed' ? 'destructive-outline' : 'outline'} size="sm">
              {stateActions.all} {formatCount(count)} {noun}
            </Button>
          )}
        </div>
        <SegmentedControl
          aria-label="Job state"
          value={state}
          onValueChange={(value) => {
            setState(value as State)
            setPage(1)
            clearSelection()
          }}
        >
          {states.map((item) => (
            <SegmentedControlItem key={item.value} value={item.value}>
              <Indicator hue={item.hue} />
              {item.label}
              <SegmentedControlCount>{formatCount(item.count(queue))}</SegmentedControlCount>
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <TableFrame>
          <Table>
            <TableHeader>
              <TableRow>
                {selectable ? (
                  <TableSelectionHead>
                    <Checkbox
                      aria-label="Select all jobs on this page"
                      checked={pageSelected || allSelected}
                      indeterminate={selecting && !pageSelected && !allSelected}
                      disabled={visible.length === 0}
                      onCheckedChange={(checked) => {
                        setAllSelected(false)
                        setSelected(checked ? new Set(visible.map((job) => job.id)) : new Set())
                      }}
                    />
                  </TableSelectionHead>
                ) : null}
                {cells.map((column, index) => (
                  <TableHead key={column.label} className={column.end ? 'text-right' : undefined}>
                    {column.label}
                    {index === 0 && selectable && selecting ? (
                      <SelectionBar aria-label="Actions for the selected jobs">
                        <DropdownMenu>
                          <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>
                            {allSelected
                              ? `All ${formatCount(total)} selected`
                              : `${selected.size} selected`}
                            <Icon name="caret-down" data-icon="inline-end" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="w-auto min-w-52">
                            <DropdownMenuItem
                              onClick={() => {
                                setSelected(new Set(visible.map((job) => job.id)))
                                setAllSelected(true)
                              }}
                            >
                              Select all {formatCount(total)} {noun} jobs
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={clearSelection}>
                              Clear selection
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        {stateActions.selected.map((item) => (
                          <Button key={item} variant="outline" size="sm">
                            {item}
                          </Button>
                        ))}
                        {stateActions.destructive === null ? null : (
                          <Button variant="destructive-outline" size="sm">
                            {stateActions.destructive}
                          </Button>
                        )}
                      </SelectionBar>
                    ) : null}
                  </TableHead>
                ))}
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={span + (selectable ? 1 : 0)}>
                    <Empty>
                      <EmptyHeader>
                        <EmptyTitle>No {noun} jobs</EmptyTitle>
                        <EmptyDescription>
                          {applied
                            ? `No ${noun} job matches the filters.`
                            : `The queue has no ${noun} jobs now.`}
                        </EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                visible.map((job) => (
                  <TableRow
                    key={job.id}
                    data-state={selected.has(job.id) || allSelected ? 'selected' : undefined}
                  >
                    {selectable ? (
                      <TableSelectionCell>
                        <Checkbox
                          aria-label={`Select job ${job.id}`}
                          checked={selected.has(job.id) || allSelected}
                          onCheckedChange={(checked) => toggle(job.id, checked)}
                        />
                      </TableSelectionCell>
                    ) : null}
                    {cells.map((column) => (
                      <TableCell
                        key={column.label}
                        className={column.end ? 'text-right tabular-nums' : undefined}
                      >
                        {column.cell(job)}
                      </TableCell>
                    ))}
                    <TableCell className="text-right">
                      <RowMenu job={job} state={state} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <TablePages page={page} total={total} noun={`${noun} jobs`} onPage={setPage} />
        </TableFrame>
      </SectionContent>
    </Section>
  )
}

function QueuePage({
  queue,
  jobs,
  metrics,
  initialState,
  initialSelection = 0,
}: {
  queue: Queue
  jobs: Job[]
  metrics: Metric[]
  initialState: State
  initialSelection?: number
}) {
  return (
    <JobQueueShell page="queues" crumbs={[{ label: 'Queues', href: '#' }, { label: queue.name }]}>
      <QueueHeader queue={queue} />
      <Section>
        <SectionContent>
          <Grid>
            {metrics.map((metric) => (
              <MetricCard key={metric.label} metric={metric} />
            ))}
          </Grid>
        </SectionContent>
      </Section>
      <Jobs
        queue={queue}
        jobs={jobs}
        initialState={initialState}
        initialSelection={initialSelection}
      />
    </JobQueueShell>
  )
}

/* The data of the three states */

function findQueue(name: string): Queue {
  const queue = queues.find((item) => item.name === name)
  if (queue === undefined) {
    throw new Error(`The fixtures have no ${name} queue.`)
  }
  return queue
}

const transactional = findQueue('emails:transactional')
const webhooks = findQueue('webhooks.stripe.deliver')

/** A queue that was just made: no job has run yet. */
const newQueue: Queue = {
  ...transactional,
  name: 'emails:digest',
  description: 'The weekly digest for each workspace.',
  waiting: 0,
  active: 0,
  delayed: 0,
  prioritized: 0,
  failed: 0,
  completed: 0,
  workers: 2,
  concurrency: 10,
  throughputPerMinute: 0,
  p95DurationMs: null,
  oldestWaitingAt: null,
  lastFailureAt: null,
}

type Changes = { throughput: string; failureRate: string; p95: string; oldest: string }

function metricsOf(queue: Queue, failureRate: number | null, changes: Changes | null): Metric[] {
  const hourly = failureRate === null ? null : hourlyOf(queue, failureRate)

  return [
    {
      label: 'Throughput',
      description: 'Jobs that finished in a minute, as the mean of the last hour.',
      value:
        queue.throughputPerMinute === 0 ? '—' : `${formatCount(queue.throughputPerMinute)}/min`,
      change: changes?.throughput ?? null,
      tone: 'neutral',
      period: 'Last 24 hours',
      spark:
        hourly === null
          ? null
          : { data: hourly.throughput, format: (value) => `${formatCount(value)}/min` },
    },
    {
      label: 'Failure rate',
      description: 'Failed jobs as a share of the finished jobs in the last 24 hours.',
      value: failureRate === null ? '—' : `${failureRate}%`,
      change: changes?.failureRate ?? null,
      tone: 'bad',
      period: 'Last 24 hours',
      spark: hourly === null ? null : { data: hourly.failureRate, format: (value) => `${value}%` },
    },
    {
      label: 'Duration p95',
      description: '95% of the jobs in the last 24 hours ran in this time or less.',
      value: queue.p95DurationMs === null ? '—' : formatDuration(queue.p95DurationMs),
      change: changes?.p95 ?? null,
      tone: 'bad',
      period: 'Last 24 hours',
      spark: null,
    },
    {
      label: 'Oldest waiting',
      description: 'How long the oldest waiting job has waited for a worker.',
      value:
        queue.oldestWaitingAt === null
          ? '—'
          : formatDuration(Date.parse(NOW) - Date.parse(queue.oldestWaitingAt)),
      change: changes?.oldest ?? null,
      tone: 'bad',
      period: 'Now',
      spark: null,
    },
  ]
}

const meta = {
  title: 'Screens/Job Queue/Queue',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/**
 * A queue that has no jobs yet. The metrics have no values, every state
 * counts zero, and the table tells that the state is empty.
 */
export const FirstRun: Story = {
  render: () => (
    <QueuePage
      queue={newQueue}
      jobs={[]}
      metrics={metricsOf(newQueue, null, null)}
      initialState="waiting"
    />
  ),
}

/** A small queue that runs well: a few waiting and active jobs, and three failed. */
export const Usual: Story = {
  render: () => (
    <QueuePage
      queue={transactional}
      jobs={manyJobs(120, {
        queue: transactional.name,
        names: ['send-receipt', 'send-password-reset', 'send-sign-in-link'],
        failedReasons: [
          'SMTP 421 4.7.0 Try again later: the provider limits this sender to 30 messages a second.',
        ],
      })}
      metrics={metricsOf(transactional, 0.2, {
        throughput: '↓ 4.1%',
        failureRate: 'No change',
        p95: '↓ 60 ms',
        oldest: 'No change',
      })}
      initialState="waiting"
    />
  ),
}

/**
 * The busiest queue: 2,417 failed jobs with long reasons, 11,482 delayed and
 * 38.1M completed. The failed jobs are open, and three of them are selected.
 */
export const Extreme: Story = {
  render: () => (
    <QueuePage
      queue={webhooks}
      jobs={manyJobs(500)}
      metrics={metricsOf(webhooks, 3.8, {
        throughput: '↑ 12.0%',
        failureRate: '↑ 181.6%',
        p95: '↑ 2.1 s',
        oldest: '↑ 31 min',
      })}
      initialState="failed"
      initialSelection={3}
    />
  ),
}
