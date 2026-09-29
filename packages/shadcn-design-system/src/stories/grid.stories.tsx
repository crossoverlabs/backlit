import type { Meta, StoryObj } from '@storybook/react-vite'

import { Badge } from '../components/ui/badge.tsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.tsx'
import { Field, FieldLabel } from '../components/ui/field.tsx'
import { Grid } from '../components/ui/grid.tsx'
import { Input } from '../components/ui/input.tsx'
import { queueSettings, queues, type Queue } from './screens/fixtures/job_queue.ts'

const stateBadge: Record<Queue['state'], 'success' | 'warning' | 'destructive'> = {
  'running': 'success',
  'paused': 'warning',
  'rate-limited': 'warning',
  'no-workers': 'destructive',
}

function QueuePanel({ queue }: { queue: Queue }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="truncate">{queue.name}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <Badge variant={stateBadge[queue.state]}>{queue.state}</Badge>
        <div className="flex justify-between tabular-nums">
          <span className="text-muted-foreground">Waiting</span>
          {queue.waiting.toLocaleString()}
        </div>
        <div className="flex justify-between tabular-nums">
          <span className="text-muted-foreground">Failed</span>
          {queue.failed.toLocaleString()}
        </div>
      </CardContent>
    </Card>
  )
}

const meta = {
  title: 'UI/Grid',
  component: Grid,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Grid>

export default meta
type Story = StoryObj<typeof meta>

/** Panels of the default size. The width decides the number of columns. */
export const Default: Story = {
  render: () => (
    <Grid>
      {queues.slice(0, 4).map((queue) => (
        <QueuePanel key={queue.name} queue={queue} />
      ))}
    </Grid>
  ),
}

/** All ten queues. The last row holds the rest, at the same column width. */
export const ManyItems: Story = {
  render: () => (
    <Grid>
      {queues.map((queue) => (
        <QueuePanel key={queue.name} queue={queue} />
      ))}
    </Grid>
  ),
}

/** Large columns, for panels that hold a chart or a list. */
export const Large: Story = {
  render: () => (
    <Grid size="lg">
      {queues.slice(0, 3).map((queue) => (
        <QueuePanel key={queue.name} queue={queue} />
      ))}
    </Grid>
  ),
}

/** Form fields in a grid of the default size. */
export const Fields: Story = {
  render: () => (
    <Grid>
      <Field>
        <FieldLabel htmlFor="grid-concurrency">Concurrency</FieldLabel>
        <Input id="grid-concurrency" defaultValue={queueSettings.concurrency} />
      </Field>
      <Field>
        <FieldLabel htmlFor="grid-attempts">Attempts</FieldLabel>
        <Input id="grid-attempts" defaultValue={queueSettings.attempts} />
      </Field>
      <Field>
        <FieldLabel htmlFor="grid-timeout">Timeout (ms)</FieldLabel>
        <Input id="grid-timeout" defaultValue={queueSettings.timeoutMs} />
      </Field>
    </Grid>
  ),
}

/** A grid narrower than one column. Each child takes the full width. */
export const Narrow: Story = {
  render: () => (
    <div className="w-40">
      <Grid>
        {queues.slice(0, 2).map((queue) => (
          <QueuePanel key={queue.name} queue={queue} />
        ))}
      </Grid>
    </div>
  ),
}
