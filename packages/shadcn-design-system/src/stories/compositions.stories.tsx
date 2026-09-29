import type { Meta, StoryObj } from '@storybook/react-vite'

import { Badge } from '../components/ui/badge.tsx'
import { Button } from '../components/ui/button.tsx'
import { Card, CardContent } from '../components/ui/card.tsx'
import { Grid } from '../components/ui/grid.tsx'
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
  PageHeaderIcon,
  PageHeaderTitle,
} from '../components/ui/page_header.tsx'
import { SparkAreaChart } from '../components/ui/spark_chart.tsx'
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
  Widget,
  WidgetChange,
  WidgetLabel,
  WidgetMeasure,
  WidgetValue,
} from '../components/ui/widget.tsx'
import { NOW, manyJobs, queues, throughputByHour, type Job } from './screens/fixtures/job_queue.ts'
import { ArrowClockwiseIcon, FolderIcon } from './story_icons.tsx'

const queue = queues[1]
const rows = manyJobs(12)
const number = new Intl.NumberFormat('en-US')
const hourly = throughputByHour.map((point, index) => ({
  index,
  completed: point.completed,
  failed: point.failed,
}))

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

function ago(iso: string | null): string {
  if (iso === null) {
    return '—'
  }
  const minutes = Math.round((Date.parse(NOW) - Date.parse(iso)) / 60_000)
  if (minutes < 1) {
    return 'just now'
  }
  return minutes < 60 ? `${minutes} min ago` : `${Math.round(minutes / 60)} h ago`
}

function Metric({
  label,
  description,
  value,
  change,
  tone,
  category,
}: {
  label: string
  description?: string
  value: number
  change: string
  tone: 'good' | 'bad' | 'neutral'
  category?: 'completed' | 'failed'
}) {
  return (
    <Card>
      <CardContent>
        <Widget>
          <WidgetLabel description={description}>{label}</WidgetLabel>
          <WidgetMeasure>
            <WidgetValue>{number.format(value)}</WidgetValue>
            <WidgetChange tone={tone}>{change}</WidgetChange>
            {category === undefined ? null : (
              <SparkAreaChart data={hourly} index="index" categories={[category]} fill="none" />
            )}
          </WidgetMeasure>
        </Widget>
      </CardContent>
    </Card>
  )
}

const meta = {
  title: 'Compositions/Metrics And Table',
  parameters: {
    layout: 'padded',
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/**
 * A queue page: the page header, a row of metric cards, then the jobs of the
 * queue in a table. The metrics and the table have no titles of their own,
 * because the page header names them.
 */
export const Default: Story = {
  render: () => (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader>
        <PageHeaderHeading>
          <PageHeaderIcon>
            <FolderIcon />
          </PageHeaderIcon>
          <PageHeaderTitle>{queue?.name}</PageHeaderTitle>
          <Badge variant="success">running</Badge>
        </PageHeaderHeading>
        <PageHeaderDescription>{queue?.description}</PageHeaderDescription>
        <PageHeaderActions>
          <Button variant="outline">Pause</Button>
          <Button>
            <ArrowClockwiseIcon data-icon="inline-start" />
            Retry failed
          </Button>
        </PageHeaderActions>
      </PageHeader>
      <Grid>
        <Metric
          label="Completed"
          description="Jobs that finished without an error in the last 24 hours."
          value={queue?.completed ?? 0}
          change="↑ 4.3%"
          tone="good"
          category="completed"
        />
        <Metric
          label="Failed"
          description="Jobs that used all their attempts in the last 24 hours."
          value={queue?.failed ?? 0}
          change="↑ 181.6%"
          tone="bad"
          category="failed"
        />
        <Metric label="Waiting" value={queue?.waiting ?? 0} change="↑ 12.0%" tone="bad" />
        <Metric label="Delayed" value={queue?.delayed ?? 0} change="No change" tone="neutral" />
      </Grid>
      <TableFrame>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Job</TableHead>
              <TableHead>State</TableHead>
              <TableHead className="text-right">Attempts</TableHead>
              <TableHead className="text-right">Duration</TableHead>
              <TableHead>Finished</TableHead>
              <TableHead>Failed reason</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((job) => (
              <TableRow key={job.id}>
                <TableCell className="font-medium">
                  {job.name}{' '}
                  <span className="font-normal text-muted-foreground tabular-nums">#{job.id}</span>
                </TableCell>
                <TableCell>
                  <Badge variant={stateBadge[job.state]}>{job.state}</Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {job.attemptsMade} / {job.attempts}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {job.durationMs === null ? '—' : `${number.format(job.durationMs)} ms`}
                </TableCell>
                <TableCell className="text-muted-foreground">{ago(job.finishedAt)}</TableCell>
                <TableCell className="max-w-72 truncate text-muted-foreground">
                  {job.failedReason ?? '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-xs text-muted-foreground tabular-nums">
          1–12 of {number.format(queue?.completed ?? 0)}
        </p>
      </TableFrame>
    </div>
  ),
}
