import type { Meta, StoryObj } from '@storybook/react-vite'

import { Badge } from '../components/ui/badge.tsx'
import { Button } from '../components/ui/button.tsx'
import { ButtonGroup, ButtonGroupSeparator } from '../components/ui/button_group.tsx'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../components/ui/card.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown_menu.tsx'
import { Field, FieldGroup, FieldLabel } from '../components/ui/field.tsx'
import { Input } from '../components/ui/input.tsx'
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
  PageHeaderTitle,
} from '../components/ui/page_header.tsx'
import {
  Section,
  SectionActions,
  SectionContent,
  SectionDescription,
  SectionHeader,
  SectionTitle,
} from '../components/ui/section.tsx'
import { Icon } from '../icons/registry.tsx'
import { failedJob, queues } from './screens/fixtures/job_queue.ts'

const number = new Intl.NumberFormat('en-US')

const queue = queues.find((item) => item.name === failedJob.queue)

if (queue === undefined) {
  throw new Error(`The fixtures have no ${failedJob.queue} queue.`)
}

type Tone = 'default' | 'destructive'
type Size = 'default' | 'sm'

/**
 * A primary action with sub-actions. A click on the button runs the default
 * action, and the chevron opens the others.
 */
function PrimarySplit({
  label,
  items,
  tone = 'default',
  size = 'default',
}: {
  label: string
  items: string[]
  tone?: Tone
  size?: Size
}) {
  return (
    <ButtonGroup aria-label={label}>
      <Button variant={tone} size={size}>
        {label}
      </Button>
      <ButtonGroupSeparator />
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant={tone}
              size={size === 'sm' ? 'icon-sm' : 'icon'}
              aria-label={`More ${label.toLowerCase()} actions`}
            />
          }
        >
          <Icon name="caret-down" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto min-w-48">
          {items.map((item) => (
            <DropdownMenuItem key={item} variant={tone}>
              {item}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  )
}

/** A secondary action with sub-actions and no default: the button opens the menu. */
function SecondaryMenu({
  label,
  items,
  size = 'default',
}: {
  label: string
  items: string[]
  size?: Size
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size={size} />}>
        {label}
        <Icon name="caret-down" data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-40">
        {items.map((item) => (
          <DropdownMenuItem key={item}>{item}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function JobPageHeader() {
  return (
    <PageHeader>
      <PageHeaderHeading>
        <PageHeaderTitle>Job {failedJob.id}</PageHeaderTitle>
        <Badge variant="destructive">Failed</Badge>
      </PageHeaderHeading>
      <PageHeaderDescription>
        {failedJob.name} on {failedJob.queue} · failed after {failedJob.attemptsMade} attempts
      </PageHeaderDescription>
      <PageHeaderActions>
        <Button variant="outline" render={<a href="#logs" />} nativeButton={false}>
          View logs
        </Button>
        <SecondaryMenu label="Move" items={['To another queue', 'To the delayed set']} />
        <Button variant="destructive-outline">Remove job</Button>
        <PrimarySplit
          label="Retry job"
          items={['Retry all failed in this queue', 'Retry with a new payload']}
        />
      </PageHeaderActions>
    </PageHeader>
  )
}

function PayloadPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payload</CardTitle>
        <CardDescription>{failedJob.data.event.id}</CardDescription>
        <CardAction className="flex gap-1.5">
          <Button variant="outline" size="icon-sm" aria-label="Copy payload">
            <Icon name="copy" />
          </Button>
          <Button variant="outline" size="sm">
            Edit
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <pre className="font-mono text-xs leading-5 whitespace-pre-wrap">
          {JSON.stringify(
            {
              type: failedJob.data.event.type,
              account: failedJob.data.event.account,
              attempt: failedJob.attemptsMade,
            },
            null,
            2
          )}
        </pre>
      </CardContent>
    </Card>
  )
}

function RetrySettingsPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Retry settings</CardTitle>
        <CardDescription>Applies to this job only</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <div className="grid min-w-0 grid-cols-2 gap-4">
            <Field>
              <FieldLabel>Attempts</FieldLabel>
              <Input defaultValue="8" inputMode="numeric" />
            </Field>
            <Field>
              <FieldLabel>Backoff in seconds</FieldLabel>
              <Input defaultValue="30" inputMode="numeric" />
            </Field>
          </div>
        </FieldGroup>
      </CardContent>
      <CardFooter className="flex-wrap justify-end gap-2">
        <Button variant="destructive-outline">Reset to queue defaults</Button>
        <Button variant="outline">Cancel</Button>
        <PrimarySplit label="Save" items={['Save and retry now', 'Save and close']} />
      </CardFooter>
    </Card>
  )
}

function QueuePanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Queue</CardTitle>
        <CardDescription>{queue?.name}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-3">
          {(['waiting', 'delayed', 'failed'] as const).map((state) => (
            <div key={state}>
              <p className="text-lg font-semibold tabular-nums">
                {number.format(queue?.[state] ?? 0)}
              </p>
              <p className="text-muted-foreground">{state}</p>
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter className="flex-wrap justify-end gap-2">
        <Button variant="outline">Pause queue</Button>
        <PrimarySplit
          label="Drain queue"
          tone="destructive"
          items={['Drain failed jobs only', 'Delete queue']}
        />
      </CardFooter>
    </Card>
  )
}

/**
 * The action model (C24) in the four places an author can put actions. The
 * size follows the place: the default size in the page header and the panel
 * footer, the small size in a section header and a panel header.
 */
const meta = {
  title: 'Compositions/Actions',
  parameters: {
    layout: 'padded',
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/**
 * - The page header: a link, a menu, a destructive secondary action, and the
 *   primary as a split button.
 * - The section header: a menu and a trigger. It has no primary.
 * - The panel header: an icon button and a trigger.
 * - The panel footer of a form: a destructive secondary action, Cancel, and
 *   Save as a split button.
 * - The panel footer of the queue: a destructive primary action.
 */
export const InPlace: Story = {
  render: () => (
    <div className="flex max-w-5xl flex-col gap-8">
      <JobPageHeader />
      <Section>
        <SectionHeader>
          <SectionTitle>Attempts</SectionTitle>
          <SectionDescription>Every run of the job, newest first</SectionDescription>
          <SectionActions>
            <SecondaryMenu label="Export" size="sm" items={['CSV', 'JSON']} />
            <Button variant="outline" size="sm">
              Add note
            </Button>
          </SectionActions>
        </SectionHeader>
        <SectionContent>
          <div className="grid items-start gap-4 md:grid-cols-2">
            <PayloadPanel />
            <RetrySettingsPanel />
          </div>
          <QueuePanel />
        </SectionContent>
      </Section>
    </div>
  ),
}

/** At a narrow width the actions go below the title and the row wraps. No action moves into a menu. */
export const Narrow: Story = {
  render: () => (
    <div className="max-w-sm">
      <JobPageHeader />
    </div>
  ),
}
