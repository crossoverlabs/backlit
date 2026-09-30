import type { Meta, StoryObj } from '@storybook/react-vite'
import { ArrowClockwiseIcon, CheckIcon } from './story_icons.tsx'

import { Avatar, AvatarFallback } from '../components/ui/avatar.tsx'
import { Badge } from '../components/ui/badge.tsx'
import { Button } from '../components/ui/button.tsx'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/card.tsx'
import { Indicator } from '../components/ui/indicator.tsx'
import { RelativeTime } from '../components/ui/relative_time.tsx'
import { Separator } from '../components/ui/separator.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.tsx'
import {
  Timeline,
  TimelineActions,
  TimelineBody,
  TimelineContent,
  TimelineDate,
  TimelineDescription,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineMarker,
  TimelineMeta,
  TimelinePreview,
  TimelineTrigger,
  TimelineTitle,
} from '../components/ui/timeline.tsx'
import { Icon } from '../icons/registry.tsx'

/* The status of the item colours the mark; these only choose the icon. */

function DoneIndicator() {
  return (
    <TimelineIndicator>
      <CheckIcon strokeWidth={2.5} />
    </TimelineIndicator>
  )
}

function ActiveIndicator() {
  return (
    <TimelineIndicator>
      <ArrowClockwiseIcon strokeWidth={2.5} />
    </TimelineIndicator>
  )
}

function FailedIndicator() {
  return (
    <TimelineIndicator>
      <Icon name="close" />
    </TimelineIndicator>
  )
}

/** The present of the stories, so a time shows the same text on every run. */
const NOW = '2026-09-28T14:32:00Z'

/** The time of an item: a date value, shown as the date field shows it. */
function At({ value }: { value: string }) {
  return <RelativeTime value={value} now={NOW} timeZone="UTC" />
}

/** The attempts of a failed job, newest first, each with its error message. */
const attempts = [
  { attempt: 5, at: '14:31', ms: 10_004, message: 'connect ETIMEDOUT 203.0.113.42:443' },
  { attempt: 4, at: '14:23', ms: 10_002, message: 'connect ETIMEDOUT 203.0.113.42:443' },
  { attempt: 3, at: '14:19', ms: 10_001, message: 'connect ETIMEDOUT 203.0.113.42:443' },
  { attempt: 2, at: '14:17', ms: 5_210, message: '502 Bad Gateway' },
  { attempt: 1, at: '14:16', ms: 842, message: '502 Bad Gateway' },
]

const meta = {
  title: 'UI/Timeline',
  component: Timeline,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    orientation: {
      control: 'select',
      options: ['vertical', 'horizontal'],
    },
  },
} satisfies Meta<typeof Timeline>

export default meta
type Story = StoryObj<typeof meta>

export const Vertical: Story = {
  render: () => (
    <div className="max-w-lg">
      <Timeline>
        <TimelineItem status="completed">
          <DoneIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Backup method added</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-22T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <p className="text-xs text-foreground/90">
                ACH Mercury Bank is available for fallback collection.
              </p>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>

        <TimelineItem status="completed">
          <DoneIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Finance owner notified</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-21T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline">Andre Costa</Badge>
              <Badge variant="success">Email opened</Badge>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>

        <TimelineItem status="pending">
          <TimelineIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Review queued</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-20T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody className="flex flex-col gap-1.5">
              <p className="text-xs text-foreground/90">
                Collections review waits for the retry result.
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline">Queue billing</Badge>
                <Badge variant="warning">SLA 24h</Badge>
              </div>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>

        <TimelineItem status="current">
          <ActiveIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Smart retry scheduled</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-18T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <p className="text-xs text-foreground/90">
                Retry runs against the saved Visa method.
              </p>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>
      </Timeline>
    </div>
  ),
}

export const WithCard: Story = {
  render: () => (
    <div className="max-w-lg">
      <Timeline>
        <TimelineItem status="completed">
          <DoneIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Invoice issued</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-16T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <Card size="sm">
                <CardHeader>
                  <CardTitle>INV-20418</CardTitle>
                  <CardDescription>Sent to the finance inbox for approval.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-muted-foreground">Amount due</span>
                    <span className="text-sm font-medium">$4,820.00</span>
                  </div>
                </CardContent>
              </Card>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>

        <TimelineItem status="current">
          <ActiveIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Charge in progress</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-18T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <Card size="sm">
                <CardHeader>
                  <CardTitle>Visa ending 4242</CardTitle>
                  <CardDescription>
                    Smart retry runs every 48 hours until it clears.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="info">Attempt 2 of 4</Badge>
                  <Badge variant="outline">Next May 20</Badge>
                </CardContent>
              </Card>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>

        <TimelineItem status="pending">
          <TimelineIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Receipt sent</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-20T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
          </TimelineContent>
        </TimelineItem>
      </Timeline>
    </div>
  ),
}

export const WithTable: Story = {
  render: () => (
    <div className="max-w-xl">
      <Timeline>
        <TimelineItem status="completed">
          <DoneIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Retry attempts recorded</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-19T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-24">Attempt</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Result</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-medium">1</TableCell>
                      <TableCell>Visa 4242</TableCell>
                      <TableCell>
                        <Badge variant="destructive">Declined</Badge>
                      </TableCell>
                      <TableCell className="text-right">$4,820.00</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">2</TableCell>
                      <TableCell>Visa 4242</TableCell>
                      <TableCell>
                        <Badge variant="warning">Pending</Badge>
                      </TableCell>
                      <TableCell className="text-right">$4,820.00</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">3</TableCell>
                      <TableCell>ACH Mercury</TableCell>
                      <TableCell>
                        <Badge variant="secondary">Queued</Badge>
                      </TableCell>
                      <TableCell className="text-right">$4,820.00</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>

        <TimelineItem status="pending">
          <TimelineIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Collections review</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-23T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <p className="text-xs text-foreground/90">
                Opens once the final attempt reports back.
              </p>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>
      </Timeline>
    </div>
  ),
}

export const Horizontal: Story = {
  render: () => (
    <div className="w-full max-w-3xl">
      <Timeline orientation="horizontal">
        <TimelineItem status="completed">
          <DoneIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Card expiry flagged</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-20T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <Badge variant="outline">PM-7741</Badge>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>

        <TimelineItem status="completed">
          <DoneIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Owner notified</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-21T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <Badge variant="success">Email opened</Badge>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>

        <TimelineItem status="current">
          <ActiveIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Smart retry</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-22T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <Badge variant="info">Attempt 2 of 4</Badge>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>

        <TimelineItem status="pending">
          <TimelineIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Review queued</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-23T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <Badge variant="warning">SLA 24h</Badge>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>
      </Timeline>
    </div>
  ),
}

export const Simple: Story = {
  render: () => (
    <div className="max-w-lg">
      <Timeline>
        <TimelineItem status="completed">
          <DoneIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Invoice created</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-16T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem status="current">
          <ActiveIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Charge in progress</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-18T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem status="pending">
          <TimelineIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Receipt sent</TimelineTitle>
              <TimelineDate>
                <At value="2026-05-20T00:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
          </TimelineContent>
        </TimelineItem>
      </Timeline>
    </div>
  ),
}

export const OrderTracking: Story = {
  render: () => (
    <div className="max-w-lg">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold">Order #BL-28491</h3>
          <p className="text-sm text-muted-foreground">Arrives Tuesday, 25 August</p>
        </div>
        <Badge variant="warning">In transit</Badge>
      </div>

      <Timeline>
        <TimelineItem status="completed">
          <DoneIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Order placed</TimelineTitle>
              <TimelineDate>
                <At value="2026-08-17T15:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead className="w-16 text-right">Qty</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-medium">Desk lamp</TableCell>
                      <TableCell className="text-right">1</TableCell>
                      <TableCell className="text-right">$98.00</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Cable tray</TableCell>
                      <TableCell className="text-right">2</TableCell>
                      <TableCell className="text-right">$150.00</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>

        <TimelineItem status="completed">
          <DoneIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Payment confirmed</TimelineTitle>
              <TimelineDate>
                <At value="2026-08-17T15:04:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline">Visa 4242</Badge>
              <Badge variant="success">Charged $248.00</Badge>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>

        <TimelineItem status="current">
          <ActiveIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>In transit</TimelineTitle>
              <TimelineDate>
                <At value="2026-08-19T09:45:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <Card size="sm">
                <CardHeader>
                  <CardTitle>BlueDart BL-928471</CardTitle>
                  <CardDescription>
                    Left the Mumbai sorting hub and moves to your city.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-baseline justify-between">
                  <span className="text-xs text-muted-foreground">Delivery window</span>
                  <span className="text-sm font-medium">10 AM - 6 PM</span>
                </CardContent>
              </Card>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>

        <TimelineItem status="pending">
          <TimelineIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Delivered</TimelineTitle>
              <TimelineDate>
                <At value="2026-08-25T18:00:00Z" />
              </TimelineDate>
            </TimelineHeader>
            <TimelineBody>
              <p className="text-xs text-foreground/90">Signature is required at handover.</p>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>
      </Timeline>
    </div>
  ),
}

/**
 * The attempts of a failed job. Each failed attempt has the failed status,
 * which colours its mark, and shows its error message and its duration.
 */
export const Attempts: Story = {
  render: () => (
    <div className="max-w-md">
      <Timeline>
        {attempts.map((item) => (
          <TimelineItem key={item.attempt} status="failed">
            <FailedIndicator />
            <TimelineContent>
              <TimelineHeader>
                <TimelineTitle>Attempt {item.attempt} failed</TimelineTitle>
                <TimelineDate>
                  <At value={`2026-09-28T${item.at}:00Z`} />
                </TimelineDate>
              </TimelineHeader>
              <TimelineBody>
                <p className="font-mono text-xs text-muted-foreground">
                  {item.message} · {(item.ms / 1000).toFixed(1)} s
                </p>
              </TimelineBody>
            </TimelineContent>
          </TimelineItem>
        ))}
        <TimelineItem status="completed">
          <DoneIndicator />
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Added to webhooks.stripe.deliver</TimelineTitle>
              <TimelineDate>
                <At value="2026-09-27T14:10:00Z" />
              </TimelineDate>
            </TimelineHeader>
          </TimelineContent>
        </TimelineItem>
      </Timeline>
    </div>
  ),
}

const events: {
  at: string
  title: string
  tone: 'neutral' | 'info' | 'success'
  rule?: string
}[] = [
  { at: '09:22', title: 'Status set to Pending by Priya Raman', tone: 'success' },
  { at: '09:21', title: 'Assigned to Priya Raman by Tomás Silva', tone: 'neutral' },
  { at: '09:15', title: 'Priority set to Urgent by Priya Raman', tone: 'info' },
  { at: '09:14', title: 'Tag "webhooks" added', tone: 'neutral', rule: 'Route integrations' },
  { at: '09:12', title: 'Ticket created by email', tone: 'neutral' },
]

/** A long list of events at the compact density: less space on the rail. */
export const Compact: Story = {
  render: () => (
    <div className="max-w-xl">
      <Timeline density="compact">
        {events.map((event) => (
          <TimelineItem key={event.at}>
            <TimelineMarker>
              <Indicator tone={event.tone} />
            </TimelineMarker>
            <TimelineContent>
              <TimelineHeader>
                <TimelineTitle>{event.title}</TimelineTitle>
                <TimelineDate>
                  <At value={`2026-09-28T${event.at}:00Z`} />
                </TimelineDate>
              </TimelineHeader>
              {event.rule === undefined ? null : <TimelineMeta>Rule: {event.rule}</TimelineMeta>}
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </div>
  ),
}

const messages = [
  {
    id: 'm3',
    author: 'Priya Raman',
    initials: 'PR',
    at: '2026-09-28T09:40:00Z',
    body: 'We found the cause. Our outbound traffic now comes from a new range. Please add it to your allow-list.',
  },
  {
    id: 'm2',
    author: 'Maya Brooks',
    initials: 'MB',
    at: '2026-09-28T09:30:00Z',
    body: 'Any update? Three hundred stores still do not get order events, and our finance team waits for the sync.',
  },
  {
    id: 'm1',
    author: 'Maya Brooks',
    initials: 'MB',
    at: '2026-09-28T09:12:00Z',
    body: 'Our webhooks stopped at 08:40. Three hundred stores do not get order events.',
  },
]

/**
 * Items that open and close, as messages in a mail thread. A click on the
 * author or the time opens a message. A closed message shows one line of its
 * text; the newest message starts open.
 */
export const Collapsible: Story = {
  render: () => (
    <div className="max-w-xl">
      <Timeline>
        {messages.map((message, index) => (
          <TimelineItem key={message.id} collapsible defaultOpen={index === 0}>
            <TimelineMarker>
              <Avatar>
                <AvatarFallback>{message.initials}</AvatarFallback>
              </Avatar>
            </TimelineMarker>
            <TimelineContent>
              <TimelineHeader>
                <TimelineTrigger>
                  <TimelineTitle>{message.author}</TimelineTitle>
                  <TimelineDate>
                    <At value={message.at} />
                  </TimelineDate>
                </TimelineTrigger>
                <TimelineActions>
                  <Button variant="ghost" size="icon-xs" aria-label="More actions">
                    <Icon name="more" />
                  </Button>
                </TimelineActions>
              </TimelineHeader>
              <TimelinePreview>{message.body}</TimelinePreview>
              <TimelineDescription>To support@acme.example</TimelineDescription>
              <TimelineBody>
                <Card size="sm">
                  <CardContent>{message.body}</CardContent>
                </Card>
              </TimelineBody>
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </div>
  ),
}

/**
 * Marks that show what they hold. A message has the avatar of its author,
 * and an event has a dot with the tone of its kind. The body is plain text
 * here; in an app, the field of the body draws it.
 */
export const Markers: Story = {
  render: () => (
    <div className="max-w-xl">
      <Timeline>
        <TimelineItem>
          <TimelineMarker>
            <Avatar>
              <AvatarFallback>MB</AvatarFallback>
            </Avatar>
          </TimelineMarker>
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Maya Brooks</TimelineTitle>
              <TimelineDate>
                <At value="2026-09-28T09:12:00Z" />
              </TimelineDate>
              <TimelineActions>
                <Button variant="ghost" size="xs">
                  Reply
                </Button>
                <Button variant="ghost" size="icon-xs" aria-label="More actions">
                  <Icon name="more" />
                </Button>
              </TimelineActions>
            </TimelineHeader>
            <TimelineDescription>
              To support@acme.example
              <Separator variant="dot" />
              Cc devops-oncall@northwind-traders.example.com
            </TimelineDescription>
            <TimelineMeta>
              <Badge variant="outline">Email</Badge>
              <Separator variant="dot" />
              Opened 3 times
            </TimelineMeta>
            <TimelineBody>
              <Card size="sm">
                <CardContent>
                  Our webhooks stopped at 08:40. Three hundred stores do not get order events.
                </CardContent>
              </Card>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem>
          <TimelineMarker>
            <Indicator tone="info" />
          </TimelineMarker>
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Priority set to Urgent by Priya Raman</TimelineTitle>
              <TimelineDate>
                <At value="2026-09-28T09:15:00Z" />
              </TimelineDate>
            </TimelineHeader>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem>
          <TimelineMarker>
            <Avatar size="sm">
              <AvatarFallback>PR</AvatarFallback>
            </Avatar>
          </TimelineMarker>
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Priya Raman</TimelineTitle>
              <TimelineDate>
                <At value="2026-09-28T09:21:00Z" />
              </TimelineDate>
              <TimelineActions>
                <Button variant="ghost" size="icon-sm" aria-label="More actions">
                  <Icon name="more" />
                </Button>
              </TimelineActions>
            </TimelineHeader>
            <TimelineBody>
              <Card size="sm">
                <CardContent>
                  We see the failures too. I have opened an incident and will reply in 30 minutes.
                </CardContent>
              </Card>
            </TimelineBody>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem>
          <TimelineMarker>
            <Indicator tone="success" />
          </TimelineMarker>
          <TimelineContent>
            <TimelineHeader>
              <TimelineTitle>Status set to Pending</TimelineTitle>
              <TimelineDate>
                <At value="2026-09-28T09:22:00Z" />
              </TimelineDate>
            </TimelineHeader>
          </TimelineContent>
        </TimelineItem>
      </Timeline>
    </div>
  ),
}
