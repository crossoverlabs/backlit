import type { Meta, StoryObj } from '@storybook/react-vite'

import { Badge } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '../../components/ui/card.tsx'
import { CodeBlock } from '../../components/ui/code_block.tsx'
import {
  DescriptionList,
  DescriptionListItem,
  DescriptionListLabel,
  DescriptionListValue,
} from '../../components/ui/description_list.tsx'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '../../components/ui/empty.tsx'
import { ErrorView } from '../../components/ui/error_view.tsx'
import { Indicator } from '../../components/ui/indicator.tsx'
import {
  Item,
  ItemContent,
  ItemLeading,
  ItemLink,
  ItemList,
  ItemTitle,
  ItemTrailing,
} from '../../components/ui/item_list.tsx'
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
  PageHeaderTitle,
} from '../../components/ui/page_header.tsx'
import { RelativeTime } from '../../components/ui/relative_time.tsx'
import { Section, SectionAside, SectionContent } from '../../components/ui/section.tsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs.tsx'
import {
  Timeline,
  TimelineBody,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineTitle,
} from '../../components/ui/timeline.tsx'
import { Icon } from '../../icons/registry.tsx'
import {
  failedJob,
  failedJobEvents,
  fanOutError,
  manyJobEvents,
  manyJobs,
  NOW,
  timeoutError,
  type Job,
  type JobError,
  type JobEvent,
  type JobState,
} from './fixtures/job_queue.ts'
import { formatDuration } from './format.ts'
import { JobQueueShell } from './job_queue_shell.tsx'

/*
 * Screen 4 of the job queue product: one job (P2). A job opens on a record
 * page, because a stack of 40 lines and the attempts do not fit in a row
 * (C25). The main column holds the error and the payloads; the aside holds
 * the facts, the attempts and the parent and child jobs.
 */

/** The badge and the dot of each state. The hues match the Queue screen. */
const stateLook: Record<
  JobState,
  {
    label: string
    badge: 'secondary' | 'info' | 'warning' | 'destructive' | 'success'
    hue: number
  }
> = {
  'waiting': { label: 'Waiting', badge: 'secondary', hue: 4 },
  'waiting-children': { label: 'Waiting for children', badge: 'secondary', hue: 4 },
  'prioritized': { label: 'Prioritized', badge: 'secondary', hue: 4 },
  'paused': { label: 'Paused', badge: 'secondary', hue: 4 },
  'active': { label: 'Active', badge: 'info', hue: 1 },
  'delayed': { label: 'Delayed', badge: 'warning', hue: 7 },
  'stalled': { label: 'Stalled', badge: 'warning', hue: 7 },
  'failed': { label: 'Failed', badge: 'destructive', hue: 8 },
  'completed': { label: 'Completed', badge: 'success', hue: 3 },
}

/** Everything the page shows about one job. */
type JobRecord = {
  id: string
  name: string
  queue: string
  state: JobState
  attemptsMade: number
  attempts: number
  createdAt: string
  processedAt: string | null
  finishedAt: string | null
  durationMs: number | null
  worker: string | null
  error: JobError | null
  events: JobEvent[]
  data: unknown
  opts: unknown
  result: unknown
  logs: string[]
  parent: { id: string; name: string; queue: string } | null
  children: Job[]
}

const dateTime = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

function formatDate(iso: string): string {
  return dateTime.format(new Date(iso))
}

function toJson(value: unknown): string {
  return JSON.stringify(value, null, 2)
}

/* The header */

function JobHeader({ job }: { job: JobRecord }) {
  const look = stateLook[job.state]
  const failed = job.state === 'failed'

  return (
    <PageHeader>
      <PageHeaderHeading>
        <PageHeaderTitle>Job {job.id}</PageHeaderTitle>
        <Badge variant={look.badge}>{look.label}</Badge>
      </PageHeaderHeading>
      <PageHeaderDescription>
        {job.name} on{' '}
        <a href="#" className="text-foreground hover:underline">
          {job.queue}
        </a>
        {failed ? ` · failed after ${job.attemptsMade} attempts` : null}
      </PageHeaderDescription>
      <PageHeaderActions>
        <Button variant="destructive-outline">Remove job</Button>
        {failed ? <Button>Retry job</Button> : <Button variant="outline">Promote</Button>}
      </PageHeaderActions>
    </PageHeader>
  )
}

/* The main column */

function Payloads({ job }: { job: JobRecord }) {
  return (
    <Card>
      <CardContent>
        <Tabs defaultValue="data">
          <TabsList variant="line">
            <TabsTrigger value="data">Data</TabsTrigger>
            <TabsTrigger value="result">Result</TabsTrigger>
            <TabsTrigger value="options">Options</TabsTrigger>
            <TabsTrigger value="logs">
              Logs {job.logs.length > 0 ? job.logs.length : null}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="data">
            <CodeBlock>{toJson(job.data)}</CodeBlock>
          </TabsContent>
          <TabsContent value="result">
            {job.result === null ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>No result</EmptyTitle>
                  <EmptyDescription>A job has a result when it completes.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <CodeBlock>{toJson(job.result)}</CodeBlock>
            )}
          </TabsContent>
          <TabsContent value="options">
            <CodeBlock>{toJson(job.opts)}</CodeBlock>
          </TabsContent>
          <TabsContent value="logs">
            {job.logs.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>No logs</EmptyTitle>
                  <EmptyDescription>The worker writes logs while it runs the job.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <CodeBlock>{job.logs.join('\n')}</CodeBlock>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}

/* The aside */

function Details({ job }: { job: JobRecord }) {
  const fields: { label: string; value: string | null; mono?: boolean }[] = [
    { label: 'Attempts', value: `${job.attemptsMade} of ${job.attempts}` },
    { label: 'Created', value: formatDate(job.createdAt) },
    { label: 'Started', value: job.processedAt === null ? null : formatDate(job.processedAt) },
    { label: 'Finished', value: job.finishedAt === null ? null : formatDate(job.finishedAt) },
    {
      label: 'Duration',
      value: job.durationMs === null ? null : formatDuration(job.durationMs),
    },
    { label: 'Worker', value: job.worker, mono: true },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Details</CardTitle>
      </CardHeader>
      <CardContent>
        <DescriptionList>
          {fields.map((field) => (
            <DescriptionListItem key={field.label}>
              <DescriptionListLabel>{field.label}</DescriptionListLabel>
              <DescriptionListValue
                className={field.mono === true ? 'font-mono text-xs' : 'tabular-nums'}
              >
                {field.value}
              </DescriptionListValue>
            </DescriptionListItem>
          ))}
        </DescriptionList>
      </CardContent>
    </Card>
  )
}

type Attempt = { attempt: number; startedAt: string; end: JobEvent | null }

/** The attempts of a job, newest first, from its events. */
function attemptsOf(events: JobEvent[]): Attempt[] {
  const attempts = new Map<number, Attempt>()
  for (const event of events) {
    if (event.attempt === null) {
      continue
    }
    const current = attempts.get(event.attempt)
    if (event.kind === 'started') {
      attempts.set(event.attempt, { attempt: event.attempt, startedAt: event.at, end: null })
    } else if (
      current !== undefined &&
      (event.kind === 'retry-scheduled' || event.kind === 'failed' || event.kind === 'completed')
    ) {
      current.end = event
    }
  }
  return [...attempts.values()].toReversed()
}

function Attempts({ job }: { job: JobRecord }) {
  const attempts = attemptsOf(job.events)
  const created = job.events.find((event) => event.kind === 'created')

  return (
    <Card>
      <CardHeader>
        <CardTitle>Attempts</CardTitle>
      </CardHeader>
      <CardContent>
        <Timeline>
          {attempts.map((item) => {
            const done = item.end?.kind === 'completed'
            const running = item.end === null
            const status = running ? 'current' : done ? 'completed' : 'failed'
            const ms =
              item.end === null ? null : Date.parse(item.end.at) - Date.parse(item.startedAt)

            return (
              <TimelineItem key={item.attempt} status={status}>
                <TimelineIndicator>
                  {running ? null : <Icon name={done ? 'check' : 'close'} />}
                </TimelineIndicator>
                <TimelineContent>
                  <TimelineHeader>
                    <TimelineTitle>
                      Attempt {item.attempt} {running ? 'running' : done ? 'completed' : 'failed'}
                    </TimelineTitle>
                    <TimelineDate>
                      <RelativeTime value={item.startedAt} now={NOW} timeZone="UTC" />
                    </TimelineDate>
                  </TimelineHeader>
                  {item.end === null ? null : (
                    <TimelineBody>
                      <p className="font-mono text-xs text-muted-foreground">
                        {item.end.message}
                        {ms === null ? null : ` · ${formatDuration(ms)}`}
                      </p>
                    </TimelineBody>
                  )}
                </TimelineContent>
              </TimelineItem>
            )
          })}
          {created === undefined ? null : (
            <TimelineItem status="completed">
              <TimelineIndicator>
                <Icon name="check" />
              </TimelineIndicator>
              <TimelineContent>
                <TimelineHeader>
                  <TimelineTitle>Added to {job.queue}</TimelineTitle>
                  <TimelineDate>
                    <RelativeTime value={created.at} now={NOW} timeZone="UTC" />
                  </TimelineDate>
                </TimelineHeader>
                <TimelineBody>
                  <p className="text-xs text-muted-foreground">{created.message}</p>
                </TimelineBody>
              </TimelineContent>
            </TimelineItem>
          )}
        </Timeline>
      </CardContent>
    </Card>
  )
}

const CHILDREN_SHOWN = 8

function Family({ job }: { job: JobRecord }) {
  const shown = job.children.slice(0, CHILDREN_SHOWN)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Parent and children</CardTitle>
        {job.children.length > CHILDREN_SHOWN ? (
          <CardAction>
            <Button variant="link" size="sm" className="h-auto p-0">
              View all {job.children.length}
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>
        {job.parent === null && job.children.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No parent or children</EmptyTitle>
              <EmptyDescription>This job is not part of a flow.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ItemList density="compact">
            {job.parent === null ? null : (
              <Item>
                <ItemLeading className="w-4">
                  <Icon name="caret-up" />
                </ItemLeading>
                <ItemContent>
                  <ItemTitle>
                    <ItemLink href="#">
                      {job.parent.name}{' '}
                      <span className="font-mono text-xs text-muted-foreground">
                        {job.parent.id}
                      </span>
                    </ItemLink>
                  </ItemTitle>
                </ItemContent>
                <ItemTrailing>
                  <span className="font-normal text-muted-foreground">Parent</span>
                </ItemTrailing>
              </Item>
            )}
            {shown.map((child) => (
              <Item key={child.id}>
                <ItemLeading className="w-4">
                  <Indicator hue={stateLook[child.state].hue} />
                </ItemLeading>
                <ItemContent>
                  <ItemTitle>
                    <ItemLink href="#">
                      {child.name}{' '}
                      <span className="font-mono text-xs text-muted-foreground">{child.id}</span>
                    </ItemLink>
                  </ItemTitle>
                </ItemContent>
                <ItemTrailing>
                  <span className="font-normal text-muted-foreground">
                    {stateLook[child.state].label}
                  </span>
                </ItemTrailing>
              </Item>
            ))}
          </ItemList>
        )}
      </CardContent>
    </Card>
  )
}

/* The page */

function JobPage({ job }: { job: JobRecord }) {
  return (
    <JobQueueShell
      page="queues"
      crumbs={[
        { label: 'Queues', href: '#' },
        { label: job.queue, href: '#' },
        { label: `Job ${job.id}` },
      ]}
    >
      <JobHeader job={job} />
      <Section>
        <SectionContent>
          {job.error === null ? null : (
            <Card>
              <CardHeader>
                <CardTitle>Error</CardTitle>
              </CardHeader>
              <CardContent>
                <ErrorView error={job.error} />
              </CardContent>
            </Card>
          )}
          <Payloads job={job} />
        </SectionContent>
        <SectionAside>
          <Details job={job} />
          <Attempts job={job} />
          <Family job={job} />
        </SectionAside>
      </Section>
    </JobQueueShell>
  )
}

/* The data of the three states */

const minutesAgo = (minutes: number) => new Date(Date.parse(NOW) - minutes * 60_000).toISOString()

/** A job that was just added and waits for a worker. */
const waitingJob: JobRecord = {
  id: '38120211',
  name: 'deliver-event',
  queue: failedJob.queue,
  state: 'waiting',
  attemptsMade: 0,
  attempts: 5,
  createdAt: minutesAgo(0.2),
  processedAt: null,
  finishedAt: null,
  durationMs: null,
  worker: null,
  error: null,
  events: [
    {
      at: minutesAgo(0.2),
      kind: 'created',
      message: 'Added by stripe-event-router',
      attempt: null,
    },
  ],
  data: failedJob.data,
  opts: failedJob.opts,
  result: null,
  logs: [],
  parent: null,
  children: [],
}

/** The failed webhook job: five attempts, an error with two causes. */
const usualJob: JobRecord = {
  ...failedJob,
  error: timeoutError,
  events: failedJobEvents,
  data: failedJob.data,
  opts: failedJob.opts,
  result: failedJob.returnValue,
  logs: failedJob.logs,
  parent: { id: '38119850', name: 'route-stripe-event', queue: 'webhooks.stripe.route' },
  children: [],
}

/**
 * A fan-out job: 40 child deliveries, 13 of them failed, so the error is a
 * group of 13 errors; and 200 lines of logs.
 */
const extremeJob: JobRecord = {
  ...usualJob,
  id: '38120004',
  name: 'fan-out-event',
  error: fanOutError,
  logs: manyJobEvents(200).map((event) => `${event.at}  ${event.message}`),
  parent: null,
  children: manyJobs(40),
}

const meta = {
  title: 'Screens/Job Queue/Job',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** A job that waits for its first attempt: no error, no result, no logs. */
export const FirstRun: Story = {
  render: () => <JobPage job={waitingJob} />,
}

/** A webhook delivery that failed after five attempts, with an error and its causes. */
export const Usual: Story = {
  render: () => <JobPage job={usualJob} />,
}

/** A fan-out job with a group of 13 errors, 40 children and 200 lines of logs. */
export const Extreme: Story = {
  render: () => <JobPage job={extremeJob} />,
}
