import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { Avatar, AvatarFallback } from '../../components/ui/avatar.tsx'
import { Badge, BadgeGroup } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { ButtonGroup } from '../../components/ui/button_group.tsx'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '../../components/ui/card.tsx'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
} from '../../components/ui/combobox.tsx'
import {
  DescriptionList,
  DescriptionListItem,
  DescriptionListLabel,
  DescriptionListValue,
  DescriptionListValueDescription,
  DescriptionListValueMedia,
  DescriptionListValueTitle,
} from '../../components/ui/description_list.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown_menu.tsx'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '../../components/ui/empty.tsx'
import { Field, FieldActions, FieldGroup, FieldLabel } from '../../components/ui/field.tsx'
import { Indicator, IndicatorText } from '../../components/ui/indicator.tsx'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemLink,
  ItemList,
  ItemTitle,
  ItemTrailing,
} from '../../components/ui/item_list.tsx'
import { MarkdownEditor } from '../../components/ui/markdown_editor.tsx'
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
  PageHeaderTitle,
} from '../../components/ui/page_header.tsx'
import { RelativeTime } from '../../components/ui/relative_time.tsx'
import { Section, SectionAside, SectionContent } from '../../components/ui/section.tsx'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.tsx'
import { Separator } from '../../components/ui/separator.tsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs.tsx'
import {
  Timeline,
  TimelineActions,
  TimelineBody,
  TimelineContent,
  TimelineDate,
  TimelineDescription,
  TimelineHeader,
  TimelineItem,
  TimelineMarker,
  TimelinePreview,
  TimelineTrigger,
  TimelineTitle,
} from '../../components/ui/timeline.tsx'
import { Icon } from '../../icons/registry.tsx'
import {
  agents,
  longConversation,
  manyCustomFields,
  NOW,
  statusCategory,
  teams,
  ticketConversation,
  ticketDetail,
  tickets,
  ticketSla,
  type SlaTarget,
  type Ticket,
  type TicketMessage,
  type TicketPriority,
  type TicketStatus,
} from './fixtures/support_desk.ts'
import {
  agentOf,
  channels,
  companyOf,
  initialsOf,
  personOf,
  priorities,
  slaLabels,
  statusLabels,
  statusVariant,
} from './support_desk_parts.tsx'
import { SupportDeskShell } from './support_desk_shell.tsx'

/*
 * Screen 2 of the support desk product: one ticket (P2). The thread is a
 * record timeline: a message is a row with a body, and an event is a row with
 * no body, so it shows as one line (C29). The author avatar is the mark of a
 * message (G7). The composer is above the thread. The main area has three
 * tabs: the thread, the requester (their facts and their earlier tickets),
 * and the custom fields. The aside holds the properties, which save at once,
 * one change at a time, and the SLA targets.
 *
 * Two parts come from outside the design system in an app, so the screen
 * shows a stand-in for them:
 *
 * - The body of a message is a markdown field, and the markdown renderer of
 *   `packages/ui` draws it. The screen shows its paragraphs as plain text.
 * - Attachments have no field kind yet (G6). The screen does not show them.
 */

type SlaRow = { target: SlaTarget; label: string; dueAt: string; metAt: string | null }

type CustomField = { label: string; value: string | null }

const DESK_ADDRESS = 'support@acme.example.com'

const types: { value: string; label: string }[] = [
  { value: 'question', label: 'Question' },
  { value: 'incident', label: 'Incident' },
  { value: 'problem', label: 'Problem' },
  { value: 'task', label: 'Task' },
]

const statuses = (Object.keys(statusLabels) as TicketStatus[]).map((value) => ({
  value,
  label: statusLabels[value],
}))

/** The statuses that the send button offers, in the order of the work. */
const sendStatuses: TicketStatus[] = ['pending', 'open', 'on-hold', 'solved']

const tagOptions = [
  'webhooks',
  'p1',
  'enterprise',
  'incident-2026-09-26',
  'billing',
  'sso',
  'api',
  'bug',
  'feature-request',
]

function nameOf(message: TicketMessage): string {
  if (message.authorKind === 'requester') {
    return personOf(message.author)?.name ?? personOf(message.author)?.email ?? 'Unknown'
  }
  return agentOf(message.author)?.name ?? 'Unknown'
}

/** The time of day in the zone of a person, at `NOW`. */
function localTime(timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(NOW))
}

/* The header */

function TicketHeader({ ticket }: { ticket: Ticket }) {
  const person = personOf(ticket.requester)
  const company = companyOf(ticket.company)
  const channel = channels.find((item) => item.value === ticket.channel)?.label ?? ticket.channel

  return (
    <PageHeader>
      <PageHeaderHeading>
        <PageHeaderTitle>{ticket.subject}</PageHeaderTitle>
        <Badge variant={statusVariant[statusCategory[ticket.status]]}>
          {statusLabels[ticket.status]}
        </Badge>
        {ticket.slaDueAt === null || ticket.slaTarget === null ? null : (
          <RelativeTime
            value={ticket.slaDueAt}
            variant="deadline"
            warnWithin={15 * 60}
            look="badge"
            label={`${slaLabels[ticket.slaTarget]} due`}
            now={NOW}
            timeZone="UTC"
          />
        )}
      </PageHeaderHeading>
      <PageHeaderDescription>
        #{ticket.id} from {person?.name ?? person?.email ?? 'Unknown'}
        {company === null ? '' : ` at ${company.name}`}, by {channel.toLowerCase()},{' '}
        <RelativeTime value={ticket.createdAt} now={NOW} timeZone="UTC" />
      </PageHeaderDescription>
      <PageHeaderActions>
        <AssignButton ticket={ticket} />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="outline" size="icon" aria-label="More ticket actions" />}
          >
            <Icon name="more" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto min-w-44">
            <DropdownMenuItem>Merge into another ticket</DropdownMenuItem>
            <DropdownMenuItem>Copy link</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">Mark as spam</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </PageHeaderActions>
    </PageHeader>
  )
}

type AgentOption = { value: string; label: string }

const agentOptions: AgentOption[] = agents.map((agent) => ({ value: agent.id, label: agent.name }))

/** Assign is a people picker in a popover, not a modal (C29). */
function AssignButton({ ticket }: { ticket: Ticket }) {
  const [assignee, setAssignee] = React.useState(ticket.assignee)
  const current = agentOptions.find((option) => option.value === assignee) ?? null

  return (
    <Combobox
      items={agentOptions}
      value={current}
      onValueChange={(option: AgentOption | null) => setAssignee(option?.value ?? null)}
      itemToStringLabel={(option: AgentOption) => option.label}
    >
      <ComboboxTrigger showIcon={false} render={<Button variant="outline" />}>
        {current === null ? 'Assign' : current.label}
        <Icon name="caret-down" data-icon="inline-end" />
      </ComboboxTrigger>
      <ComboboxContent align="end" className="w-64">
        <ComboboxInput placeholder="Search people" showTrigger={false} />
        <ComboboxEmpty>No match</ComboboxEmpty>
        <ComboboxList>
          {(option: AgentOption) => (
            <ComboboxItem key={option.value} value={option}>
              <Avatar size="sm">
                <AvatarFallback>{initialsOf(option.label)}</AvatarFallback>
              </Avatar>
              {option.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

/* The thread */

function Paragraphs({ text }: { text: string }) {
  return text.split('\n\n').map((paragraph) => <p key={paragraph}>{paragraph}</p>)
}

/**
 * A message opens and closes. A closed message shows its author, its time
 * and one line of its text.
 */
function MessageItem({
  message,
  requester,
  cc,
  defaultOpen,
}: {
  message: TicketMessage
  requester: string
  cc: string[]
  defaultOpen: boolean
}) {
  const name = nameOf(message)
  const note = message.visibility === 'internal'
  const fromRequester = message.authorKind === 'requester'

  return (
    <TimelineItem collapsible defaultOpen={defaultOpen}>
      <TimelineMarker>
        <Avatar>
          <AvatarFallback>{initialsOf(name)}</AvatarFallback>
        </Avatar>
      </TimelineMarker>
      <TimelineContent>
        <TimelineHeader>
          <TimelineTrigger>
            <TimelineTitle>{name}</TimelineTitle>
            <TimelineDate>
              <RelativeTime value={message.at} now={NOW} timeZone="UTC" />
            </TimelineDate>
            {note ? <Badge variant="warning">Internal note</Badge> : null}
          </TimelineTrigger>
          <TimelineActions>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Actions for ${name}'s message`}
                  />
                }
              >
                <Icon name="more" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto min-w-40">
                {/* The server removes the quoted part of an email reply (C29). */}
                {fromRequester ? <DropdownMenuItem>View original</DropdownMenuItem> : null}
                <DropdownMenuItem>Copy link</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </TimelineActions>
        </TimelineHeader>
        <TimelinePreview>{message.body}</TimelinePreview>
        {note ? null : (
          <TimelineDescription>
            To {fromRequester ? DESK_ADDRESS : requester}
            {fromRequester
              ? cc.map((address) => (
                  <React.Fragment key={address}>
                    <Separator variant="dot" />
                    Cc {address}
                  </React.Fragment>
                ))
              : null}
          </TimelineDescription>
        )}
        {/* Attachments have no field kind yet (G6). */}
        <TimelineBody>
          <Card size="sm">
            <CardContent>
              <Paragraphs text={message.body} />
            </CardContent>
          </Card>
        </TimelineBody>
      </TimelineContent>
    </TimelineItem>
  )
}

function EventItem({ message }: { message: TicketMessage }) {
  const breach = message.body.startsWith('SLA')

  return (
    <TimelineItem>
      <TimelineMarker>
        <Indicator tone={breach ? 'danger' : 'neutral'} />
      </TimelineMarker>
      <TimelineContent>
        <TimelineHeader>
          <TimelineTitle>{message.body}</TimelineTitle>
          <TimelineDate>
            <RelativeTime value={message.at} now={NOW} timeZone="UTC" />
          </TimelineDate>
        </TimelineHeader>
      </TimelineContent>
    </TimelineItem>
  )
}

function Thread({
  messages,
  requester,
  cc,
}: {
  messages: TicketMessage[]
  requester: string
  cc: string[]
}) {
  // Newest first: the composer is above the thread, so the message to answer
  // is next to it. Only the newest message starts open, as in Gmail.
  const newest = messages.findLast((message) => message.authorKind !== 'system')

  return (
    <Timeline>
      {messages
        .toReversed()
        .map((message) =>
          message.authorKind === 'system' ? (
            <EventItem key={message.id} message={message} />
          ) : (
            <MessageItem
              key={message.id}
              message={message}
              requester={requester}
              cc={message.id === messages[0]?.id ? cc : []}
              defaultOpen={message.id === newest?.id}
            />
          )
        )}
    </Timeline>
  )
}

/* The composer */

/**
 * A reply or an internal note. The send button sets the status of the ticket
 * as it sends (C29); a note does not change the status. The editor is a plain
 * markdown editor in both modes.
 */
function Composer({ requester, cc }: { requester: string; cc: string[] }) {
  const [mode, setMode] = React.useState<'reply' | 'note'>('reply')
  const [text, setText] = React.useState('')
  const anchor = useComboboxAnchor()

  return (
    <Card>
      <CardContent>
        <Tabs value={mode} onValueChange={(value) => setMode(value as 'reply' | 'note')}>
          <TabsList variant="line">
            <TabsTrigger value="reply">Reply</TabsTrigger>
            <TabsTrigger value="note">Internal note</TabsTrigger>
          </TabsList>
          <TabsContent value="reply">
            <FieldGroup>
              <Field>
                <FieldLabel>Cc</FieldLabel>
                <Combobox items={cc} multiple defaultValue={cc}>
                  <ComboboxChips ref={anchor} className="w-full">
                    <ComboboxValue>
                      {(values: string[]) => (
                        <>
                          {values.map((value) => (
                            <ComboboxChip key={value}>{value}</ComboboxChip>
                          ))}
                          <ComboboxChipsInput placeholder="Add people" />
                        </>
                      )}
                    </ComboboxValue>
                  </ComboboxChips>
                  <ComboboxContent anchor={anchor}>
                    <ComboboxEmpty>No match</ComboboxEmpty>
                    <ComboboxList>
                      {(item: string) => (
                        <ComboboxItem key={item} value={item}>
                          {item}
                        </ComboboxItem>
                      )}
                    </ComboboxList>
                  </ComboboxContent>
                </Combobox>
              </Field>
              <MarkdownEditor
                aria-label={`Reply to ${requester}`}
                placeholder={`Reply to ${requester}`}
                value={text}
                onValueChange={setText}
                autoResize
                minHeight="8rem"
              />
              {/* A submit that also sets the status has no protocol shape yet (G8). */}
              <FieldActions>
                <ButtonGroup>
                  <Button disabled={text === ''}>Send as {statusLabels.pending}</Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          size="icon"
                          disabled={text === ''}
                          aria-label="Send with another status"
                        />
                      }
                    >
                      <Icon name="caret-down" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-auto min-w-44">
                      {sendStatuses.slice(1).map((status) => (
                        <DropdownMenuItem key={status}>
                          Send as {statusLabels[status]}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </ButtonGroup>
              </FieldActions>
            </FieldGroup>
          </TabsContent>
          <TabsContent value="note">
            <FieldGroup>
              <MarkdownEditor
                aria-label="Internal note"
                placeholder="Only agents see a note. Type @ to mention a teammate."
                value={text}
                onValueChange={setText}
                autoResize
                minHeight="8rem"
              />
              <FieldActions>
                <Button disabled={text === ''}>Add note</Button>
              </FieldActions>
            </FieldGroup>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}

/* The aside */

/** A property of the ticket. A change saves at once (C29). */
function SelectProperty<Value extends string>({
  label,
  options,
  initial,
}: {
  label: string
  options: { value: Value; label: string }[]
  initial: Value | null
}) {
  const [value, setValue] = React.useState<Value | null>(initial)

  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select items={options} value={value} onValueChange={setValue}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="None" />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

function Properties({ ticket, type }: { ticket: Ticket; type: string | null }) {
  const anchor = useComboboxAnchor()
  const [assignee, setAssignee] = React.useState(ticket.assignee)
  const current = agentOptions.find((option) => option.value === assignee) ?? null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Properties</CardTitle>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <SelectProperty label="Status" options={statuses} initial={ticket.status} />
          <SelectProperty
            label="Priority"
            options={priorities.map((item) => ({ value: item.value, label: item.label }))}
            initial={ticket.priority satisfies TicketPriority | null}
          />
          <SelectProperty label="Type" options={types} initial={type} />
          <Field>
            <FieldLabel>Assignee</FieldLabel>
            <Combobox
              items={agentOptions}
              value={current}
              onValueChange={(option: AgentOption | null) => setAssignee(option?.value ?? null)}
              itemToStringLabel={(option: AgentOption) => option.label}
            >
              <ComboboxInput placeholder="Unassigned" className="w-full" />
              <ComboboxContent>
                <ComboboxEmpty>No match</ComboboxEmpty>
                <ComboboxList>
                  {(option: AgentOption) => (
                    <ComboboxItem key={option.value} value={option}>
                      <Avatar size="sm">
                        <AvatarFallback>{initialsOf(option.label)}</AvatarFallback>
                      </Avatar>
                      {option.label}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </Field>
          <SelectProperty
            label="Team"
            options={teams.map((team) => ({ value: team, label: team }))}
            initial={ticket.group}
          />
          <Field>
            <FieldLabel>Tags</FieldLabel>
            <Combobox items={tagOptions} multiple defaultValue={ticket.tags}>
              <ComboboxChips ref={anchor} className="w-full">
                <ComboboxValue>
                  {(values: string[]) => (
                    <>
                      {values.map((value) => (
                        <ComboboxChip key={value}>{value}</ComboboxChip>
                      ))}
                      <ComboboxChipsInput placeholder="Add a tag" />
                    </>
                  )}
                </ComboboxValue>
              </ComboboxChips>
              <ComboboxContent anchor={anchor}>
                <ComboboxEmpty>No match</ComboboxEmpty>
                <ComboboxList>
                  {(item: string) => (
                    <ComboboxItem key={item} value={item}>
                      {item}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

function Requester({ ticket }: { ticket: Ticket }) {
  const person = personOf(ticket.requester)
  const company = companyOf(ticket.company)
  if (person === null) {
    return null
  }
  const name = person.name ?? person.email

  return (
    <Card>
      <CardHeader>
        <CardTitle>Contact</CardTitle>
      </CardHeader>
      <CardContent>
        <DescriptionList>
          <DescriptionListItem>
            <DescriptionListLabel>Name</DescriptionListLabel>
            <DescriptionListValue>
              <DescriptionListValueMedia>
                <Avatar size="sm">
                  <AvatarFallback>{initialsOf(name)}</AvatarFallback>
                </Avatar>
                <DescriptionListValueTitle render={<a href="#" />}>
                  {name}
                </DescriptionListValueTitle>
                <DescriptionListValueDescription>{person.email}</DescriptionListValueDescription>
              </DescriptionListValueMedia>
            </DescriptionListValue>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListLabel>Organization</DescriptionListLabel>
            <DescriptionListValue>
              {company === null ? null : (
                <>
                  <DescriptionListValueTitle render={<a href="#" />}>
                    {company.name}
                  </DescriptionListValueTitle>
                  <DescriptionListValueDescription>{company.plan}</DescriptionListValueDescription>
                </>
              )}
            </DescriptionListValue>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListLabel>Title</DescriptionListLabel>
            <DescriptionListValue>{person.title}</DescriptionListValue>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListLabel>Local time</DescriptionListLabel>
            <DescriptionListValue>
              {person.timezone === null ? null : localTime(person.timezone)}
            </DescriptionListValue>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListLabel>Phone</DescriptionListLabel>
            <DescriptionListValue>{person.phone}</DescriptionListValue>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListLabel>Tags</DescriptionListLabel>
            <DescriptionListValue>
              {person.tags.length === 0 ? null : (
                <BadgeGroup>
                  {person.tags.map((tag) => (
                    <Badge key={tag} variant="outline">
                      {tag}
                    </Badge>
                  ))}
                </BadgeGroup>
              )}
            </DescriptionListValue>
          </DescriptionListItem>
        </DescriptionList>
      </CardContent>
    </Card>
  )
}

function SlaTargets({ rows }: { rows: SlaRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>SLA targets</CardTitle>
      </CardHeader>
      <CardContent>
        <DescriptionList>
          {rows.map((row) => (
            <DescriptionListItem key={row.target}>
              <DescriptionListLabel>{row.label}</DescriptionListLabel>
              <DescriptionListValue>
                {row.metAt === null ? (
                  <RelativeTime
                    value={row.dueAt}
                    variant="deadline"
                    warnWithin={15 * 60}
                    look="badge"
                    label={`${row.label} due`}
                    now={NOW}
                    timeZone="UTC"
                  />
                ) : (
                  <Badge variant="success">Met</Badge>
                )}
              </DescriptionListValue>
            </DescriptionListItem>
          ))}
        </DescriptionList>
      </CardContent>
    </Card>
  )
}

function PreviousTickets({ ticket }: { ticket: Ticket }) {
  const person = personOf(ticket.requester)
  const earlier = tickets.filter(
    (item) => item.requester === ticket.requester && item.id !== ticket.id
  )
  const total = Math.max((person?.tickets ?? 0) - 1, earlier.length)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {total} {total === 1 ? 'ticket' : 'tickets'} from {person?.name ?? person?.email}
        </CardTitle>
        {total > earlier.length ? (
          <CardAction>
            <Button variant="link" size="sm" className="h-auto p-0">
              View all {total}
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>
        {earlier.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No previous tickets</EmptyTitle>
              <EmptyDescription>This is the first ticket from this person.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ItemList>
            {earlier.map((item) => (
              <Item key={item.id}>
                <ItemContent>
                  <ItemTitle>
                    <ItemLink href="#">{item.subject}</ItemLink>
                  </ItemTitle>
                  <ItemDescription>
                    #{item.id}, <RelativeTime value={item.createdAt} now={NOW} timeZone="UTC" />
                  </ItemDescription>
                </ItemContent>
                <ItemTrailing>
                  <IndicatorText
                    tone={
                      statusCategory[item.status] === 'solved'
                        ? 'success'
                        : statusCategory[item.status] === 'pending'
                          ? 'warning'
                          : 'info'
                    }
                  >
                    {statusLabels[item.status]}
                  </IndicatorText>
                </ItemTrailing>
              </Item>
            ))}
          </ItemList>
        )}
      </CardContent>
    </Card>
  )
}

function Details({ fields }: { fields: CustomField[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Custom fields</CardTitle>
      </CardHeader>
      <CardContent>
        <DescriptionList>
          {fields.map((field) => (
            <DescriptionListItem key={field.label}>
              <DescriptionListLabel>{field.label}</DescriptionListLabel>
              <DescriptionListValue>{field.value}</DescriptionListValue>
            </DescriptionListItem>
          ))}
        </DescriptionList>
      </CardContent>
    </Card>
  )
}

/* The page */

function TicketPage({
  ticket,
  messages,
  sla,
  type,
  cc,
  fields,
}: {
  ticket: Ticket
  messages: TicketMessage[]
  sla: SlaRow[]
  type: string | null
  cc: string[]
  fields: CustomField[]
}) {
  const person = personOf(ticket.requester)
  const requester = person?.name ?? person?.email ?? 'the requester'

  return (
    <SupportDeskShell
      page="tickets"
      crumbs={[{ label: 'Tickets', href: '#' }, { label: `#${ticket.id}` }]}
    >
      <TicketHeader ticket={ticket} />
      <Section>
        <SectionContent>
          <Tabs defaultValue="thread">
            <TabsList variant="line">
              <TabsTrigger value="thread">Thread</TabsTrigger>
              <TabsTrigger value="requester">Requester</TabsTrigger>
              <TabsTrigger value="details">Details</TabsTrigger>
            </TabsList>
            <TabsContent value="thread">
              <Composer requester={requester} cc={cc} />
              <Card variant="flat">
                <CardHeader>
                  <CardTitle>
                    {messages.filter((message) => message.authorKind !== 'system').length} messages,
                    newest first
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Thread messages={messages} requester={requester} cc={cc} />
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="requester">
              <Requester ticket={ticket} />
              <PreviousTickets ticket={ticket} />
            </TabsContent>
            <TabsContent value="details">
              <Details fields={fields} />
            </TabsContent>
          </Tabs>
        </SectionContent>
        <SectionAside>
          <Properties ticket={ticket} type={type} />
          <SlaTargets rows={sla} />
        </SectionAside>
      </Section>
    </SupportDeskShell>
  )
}

/* The data of the three states */

const minutesFromNow = (minutes: number) =>
  new Date(Date.parse(NOW) + minutes * 60_000).toISOString()

const usualTicket = tickets.find((item) => item.id === 48213) as Ticket

/** The same ticket a minute after it came in: one email, no one assigned. */
const newTicket: Ticket = {
  ...usualTicket,
  status: 'new',
  priority: null,
  assignee: null,
  group: null,
  tags: [],
  createdAt: minutesFromNow(-1),
  updatedAt: minutesFromNow(-1),
  firstResponseAt: null,
  slaTarget: 'first-reply',
  slaDueAt: minutesFromNow(59),
  slaBreached: false,
}

const newMessages = ticketConversation
  .slice(0, 1)
  .map((message) => ({ ...message, at: newTicket.createdAt }))

/*
 * The extreme page makes its data inside, so the story gives no data as a
 * prop. Storybook writes the props of the element that a story returns into
 * its code snippet, and 200 messages as JSX text stall the manager.
 */
function ExtremeTicketPage() {
  const ticket = tickets.find((item) => item.id === 48219) as Ticket
  const messages = React.useMemo(
    () =>
      longConversation(200).map((message) =>
        message.authorKind === 'requester' ? { ...message, author: ticket.requester } : message
      ),
    [ticket.requester]
  )

  return (
    <TicketPage
      ticket={ticket}
      messages={messages}
      sla={ticketSla}
      type="problem"
      cc={ticketDetail.cc}
      fields={manyCustomFields}
    />
  )
}

const meta = {
  title: 'Screens/Support Desk/Ticket',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** A ticket a minute old: one email, no reply, no one assigned, no earlier SLA. */
export const New: Story = {
  render: () => (
    <TicketPage
      ticket={newTicket}
      messages={newMessages}
      sla={[
        {
          target: 'first-reply',
          label: slaLabels['first-reply'],
          dueAt: newTicket.slaDueAt as string,
          metAt: null,
        },
      ]}
      type={null}
      cc={ticketDetail.cc}
      fields={ticketDetail.customFields.map((field) => ({ label: field.label, value: null }))}
    />
  ),
}

/**
 * An escalated incident: replies, internal notes and events, a breached
 * resolution target, and two earlier tickets from the same person.
 */
export const Usual: Story = {
  render: () => (
    <TicketPage
      ticket={usualTicket}
      messages={ticketConversation}
      sla={ticketSla}
      type={ticketDetail.type}
      cc={ticketDetail.cc}
      fields={ticketDetail.customFields}
    />
  ),
}

/** A ticket with a subject of three lines, 200 messages and 40 custom fields. */
export const Extreme: Story = {
  render: () => <ExtremeTicketPage />,
}
