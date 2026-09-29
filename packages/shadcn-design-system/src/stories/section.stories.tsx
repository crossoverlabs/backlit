import type { Meta, StoryObj } from '@storybook/react-vite'

import { Badge } from '../components/ui/badge.tsx'
import { Button } from '../components/ui/button.tsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.tsx'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '../components/ui/field.tsx'
import { Input } from '../components/ui/input.tsx'
import {
  Section,
  SectionActions,
  SectionAside,
  SectionContent,
  SectionDescription,
  SectionHeader,
  SectionTitle,
} from '../components/ui/section.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.tsx'
import {
  failedJob,
  jobSchedulers,
  jobs,
  queueSettings,
  type Job,
} from './screens/fixtures/job_queue.ts'
import { ArrowClockwiseIcon, PlusIcon } from './story_icons.tsx'

const stateBadge: Record<Job['state'], 'success' | 'destructive' | 'warning' | 'info' | 'outline'> =
  {
    'completed': 'success',
    'failed': 'destructive',
    'stalled': 'destructive',
    'delayed': 'warning',
    'paused': 'warning',
    'active': 'info',
    'waiting': 'outline',
    'waiting-children': 'outline',
    'prioritized': 'outline',
  }

function JobsTable({ rows }: { rows: Job[] }) {
  return (
    <TableFrame>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Job</TableHead>
            <TableHead>Queue</TableHead>
            <TableHead>State</TableHead>
            <TableHead className="text-right">Attempts</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((job) => (
            <TableRow key={job.id}>
              <TableCell className="font-medium">
                {job.name} <span className="text-muted-foreground tabular-nums">#{job.id}</span>
              </TableCell>
              <TableCell className="max-w-64 truncate">{job.queue}</TableCell>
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
    </TableFrame>
  )
}

function SchedulersTable() {
  return (
    <TableFrame>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Scheduler</TableHead>
            <TableHead>Pattern</TableHead>
            <TableHead>Time zone</TableHead>
            <TableHead className="text-right">Runs</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {jobSchedulers.map((scheduler) => (
            <TableRow key={scheduler.key}>
              <TableCell className="max-w-72 truncate font-medium">{scheduler.key}</TableCell>
              <TableCell className="font-mono text-xs">
                {scheduler.pattern ?? `every ${(scheduler.everyMs ?? 0) / 1000}s`}
              </TableCell>
              <TableCell className="text-muted-foreground">{scheduler.timezone ?? '—'}</TableCell>
              <TableCell className="text-right tabular-nums">
                {scheduler.runs.toLocaleString()}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableFrame>
  )
}

function JobDetailsPanel() {
  const details = [
    ['Queue', failedJob.queue],
    ['Worker', failedJob.worker],
    ['Attempts', `${failedJob.attemptsMade} of ${failedJob.attempts}`],
    ['Duration', `${(failedJob.durationMs / 1000).toFixed(1)}s`],
    ['Backoff', `${failedJob.opts.backoff.type}, ${failedJob.opts.backoff.delay / 1000}s`],
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Details</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {details.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <span className="text-muted-foreground">{label}</span>
            <span className="wrap-anywhere">{value}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function JobErrorPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Error</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="wrap-anywhere">{failedJob.failedReason}</p>
        <pre className="max-h-64 overflow-auto rounded-md bg-muted p-3 font-mono text-xs leading-5">
          {failedJob.stacktrace}
        </pre>
      </CardContent>
    </Card>
  )
}

const meta = {
  title: 'UI/Section',
  component: Section,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Section>

export default meta
type Story = StoryObj<typeof meta>

/** A region with a title, a description and actions, above a table. */
export const Default: Story = {
  render: () => (
    <Section>
      <SectionHeader>
        <SectionTitle>Jobs</SectionTitle>
        <SectionDescription>The most recent jobs across all queues.</SectionDescription>
        <SectionActions>
          <Button variant="outline">
            <ArrowClockwiseIcon data-icon="inline-start" />
            Retry failed
          </Button>
        </SectionActions>
      </SectionHeader>
      <SectionContent>
        <JobsTable rows={jobs} />
      </SectionContent>
    </Section>
  ),
}

/** Two sections in a section. The nested titles are quieter. */
export const Nested: Story = {
  render: () => (
    <Section>
      <SectionHeader>
        <SectionTitle>Automation</SectionTitle>
        <SectionDescription>
          Jobs that run on a schedule, and the jobs that wait for them.
        </SectionDescription>
        <SectionActions>
          <Button>
            <PlusIcon data-icon="inline-start" />
            New scheduler
          </Button>
        </SectionActions>
      </SectionHeader>
      <SectionContent>
        <Section>
          <SectionHeader>
            <SectionTitle>Schedulers</SectionTitle>
          </SectionHeader>
          <SectionContent>
            <SchedulersTable />
          </SectionContent>
        </Section>
        <Section>
          <SectionHeader>
            <SectionTitle>Delayed jobs</SectionTitle>
          </SectionHeader>
          <SectionContent>
            <JobsTable rows={jobs.filter((job) => job.state === 'delayed')} />
          </SectionContent>
        </Section>
      </SectionContent>
    </Section>
  ),
}

/**
 * A record with an aside. The aside is one third of the width and stays in
 * view while the page scrolls.
 */
export const WithAside: Story = {
  render: () => (
    <Section>
      <SectionContent>
        <JobErrorPanel />
      </SectionContent>
      <SectionAside>
        <JobDetailsPanel />
      </SectionAside>
    </Section>
  ),
}

/** The same record in a narrow column. The aside goes below the content. */
export const WithAsideNarrow: Story = {
  render: () => (
    <div className="w-md">
      <Section>
        <SectionContent>
          <JobErrorPanel />
        </SectionContent>
        <SectionAside>
          <JobDetailsPanel />
        </SectionAside>
      </Section>
    </div>
  ),
}

/**
 * Settings. The title and the description are in a column at the start, and
 * the fields are beside them.
 */
export const Annotated: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      <Section layout="annotated">
        <SectionHeader>
          <SectionTitle>Processing</SectionTitle>
          <SectionDescription>
            How many jobs of {queueSettings.queue} run at the same time, and how often a failed job
            runs again.
          </SectionDescription>
        </SectionHeader>
        <SectionContent>
          <Card>
            <CardContent>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="concurrency">Concurrency</FieldLabel>
                  <Input id="concurrency" defaultValue={queueSettings.concurrency} />
                  <FieldDescription>Jobs that one worker runs at the same time.</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="attempts">Attempts</FieldLabel>
                  <Input id="attempts" defaultValue={queueSettings.attempts} />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        </SectionContent>
      </Section>
      <Section layout="annotated">
        <SectionHeader>
          <SectionTitle>Alerts</SectionTitle>
          <SectionDescription>Where to send a message when too many jobs fail.</SectionDescription>
          <SectionActions>
            <Button variant="outline">Send a test alert</Button>
          </SectionActions>
        </SectionHeader>
        <SectionContent>
          <Card>
            <CardContent>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="channel">Channel</FieldLabel>
                  <Input id="channel" defaultValue={queueSettings.alertChannel} />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        </SectionContent>
      </Section>
    </div>
  ),
}

/** Settings in a narrow column. The header goes above the fields. */
export const AnnotatedNarrow: Story = {
  render: () => (
    <div className="w-md">
      <Section layout="annotated">
        <SectionHeader>
          <SectionTitle>Alerts</SectionTitle>
          <SectionDescription>Where to send a message when too many jobs fail.</SectionDescription>
          <SectionActions>
            <Button variant="outline">Send a test alert</Button>
          </SectionActions>
        </SectionHeader>
        <SectionContent>
          <Card>
            <CardContent>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="channel-narrow">Channel</FieldLabel>
                  <Input id="channel-narrow" defaultValue={queueSettings.alertChannel} />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        </SectionContent>
      </Section>
    </div>
  ),
}

/** A header with actions and no title. The actions stay at the end. */
export const ActionsOnly: Story = {
  render: () => (
    <Section>
      <SectionHeader>
        <SectionActions>
          <Button variant="outline">Pause all</Button>
          <Button>Retry failed</Button>
        </SectionActions>
      </SectionHeader>
      <SectionContent>
        <JobsTable rows={jobs.slice(0, 4)} />
      </SectionContent>
    </Section>
  ),
}
