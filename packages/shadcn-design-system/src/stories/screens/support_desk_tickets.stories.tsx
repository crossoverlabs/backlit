import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { Avatar, AvatarFallback } from '../../components/ui/avatar.tsx'
import { Badge } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { Checkbox } from '../../components/ui/checkbox.tsx'
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxTrigger,
} from '../../components/ui/combobox.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown_menu.tsx'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '../../components/ui/empty.tsx'
import {
  FilterBar,
  FilterClearAll,
  FilterPill,
  FilterPillClear,
  FilterPillLabel,
  FilterPillMore,
  FilterPillTrigger,
  FilterPillValue,
} from '../../components/ui/filter_bar.tsx'
import { Indicator, IndicatorText, type IndicatorTone } from '../../components/ui/indicator.tsx'
import { PageHeader, PageHeaderActions, PageHeaderTitle } from '../../components/ui/page_header.tsx'
import { RelativeTime } from '../../components/ui/relative_time.tsx'
import {
  SegmentedControl,
  SegmentedControlCount,
  SegmentedControlItem,
} from '../../components/ui/segmented_control.tsx'
import { Section, SectionContent } from '../../components/ui/section.tsx'
import { SelectionBar } from '../../components/ui/selection_bar.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableSelectionCell,
  TableSelectionHead,
  TableCellDescription,
  TableCellEmpty,
  TableCellMedia,
  TableCellTitle,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.tsx'
import { Icon } from '../../icons/registry.tsx'
import {
  agents,
  companies,
  extremeCounts,
  manyTickets,
  NOW,
  people,
  statusCategory,
  teams,
  tickets,
  type SlaTarget,
  type StatusCategory,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from './fixtures/support_desk.ts'
import { formatCount } from './format.ts'
import { PAGE_SIZE, TablePages, TextFilter, TimeCell } from './job_queue_parts.tsx'
import { SupportDeskShell } from './support_desk_shell.tsx'

/*
 * Screen 1 of the support desk product: the tickets (P1). A ticket has one
 * status, so segments with counts select the status, as the states of a job
 * do. The Assignee filter selects whose tickets show; the sidebar has no views
 * with counts, because the navigation of an app is static (C29). The rows
 * come in the order of the next SLA target, so the ticket that breaches first
 * is at the top.
 */

/** The person who looks at the screen. "Me" in the Assignee filter is this agent. */
const ME = 'ag_01'

type Segment = Exclude<StatusCategory, 'spam'>

const segments: { value: Segment; label: string; tone: IndicatorTone }[] = [
  { value: 'open', label: 'Open', tone: 'info' },
  { value: 'pending', label: 'Pending', tone: 'warning' },
  { value: 'on-hold', label: 'On hold', tone: 'neutral' },
  { value: 'solved', label: 'Solved', tone: 'success' },
]

const statusLabels: Record<TicketStatus, string> = {
  'new': 'New',
  'open': 'Open',
  'pending': 'Pending',
  'on-hold': 'On hold',
  'solved': 'Solved',
  'closed': 'Closed',
  'awaiting-engineering': 'Awaiting engineering',
  'awaiting-customer': 'Awaiting customer',
  'escalated': 'Escalated',
  'refund-requested': 'Refund requested',
  'bug-confirmed': 'Bug confirmed',
  'spam': 'Spam',
}

/** The badge of a status takes the colour of its segment. */
const statusVariant: Record<
  StatusCategory,
  'info' | 'warning' | 'secondary' | 'success' | 'outline'
> = {
  'open': 'info',
  'pending': 'warning',
  'on-hold': 'secondary',
  'solved': 'success',
  'spam': 'outline',
}

const priorities: { value: TicketPriority; label: string; tone: IndicatorTone }[] = [
  { value: 'urgent', label: 'Urgent', tone: 'danger' },
  { value: 'high', label: 'High', tone: 'warning' },
  { value: 'normal', label: 'Normal', tone: 'neutral' },
  { value: 'low', label: 'Low', tone: 'neutral' },
]

const channels: { value: Ticket['channel']; label: string }[] = [
  { value: 'email', label: 'Email' },
  { value: 'chat', label: 'Chat' },
  { value: 'web-form', label: 'Web form' },
  { value: 'phone', label: 'Phone' },
  { value: 'api', label: 'API' },
]

const slaLabels: Record<SlaTarget, string> = {
  'first-reply': 'First reply',
  'next-reply': 'Next reply',
  'resolution': 'Resolution',
}

/* Lookups */

function agentOf(id: string | null) {
  return agents.find((agent) => agent.id === id) ?? null
}

function personOf(id: string) {
  return people.find((person) => person.id === id) ?? null
}

function companyOf(id: string | null) {
  return companies.find((company) => company.id === id) ?? null
}

/** Two letters for an avatar: the first letters of the first and the last name. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/)
  const first = words[0] ?? ''
  const last = words.length > 1 ? (words[words.length - 1] ?? '') : ''
  return `${Array.from(first)[0] ?? ''}${Array.from(last)[0] ?? ''}`.toUpperCase()
}

/* The SLA chip */

/**
 * The time to the nearest SLA target that is not met: a deadline that warns
 * in the last 15 minutes (Zendesk), with the target in the tooltip.
 */
function SlaChip({ ticket }: { ticket: Ticket }) {
  if (ticket.slaDueAt === null || ticket.slaTarget === null) {
    return <TableCellEmpty>—</TableCellEmpty>
  }

  return (
    <RelativeTime
      value={ticket.slaDueAt}
      variant="deadline"
      warnWithin={15 * 60}
      look="badge"
      label={`${slaLabels[ticket.slaTarget]} due`}
      now={NOW}
      timeZone="UTC"
    />
  )
}

/* Filters */

/**
 * A filter of many values: the pill opens a combobox that takes several
 * values, as the one-value `ChoiceFilter` does.
 */
function ChoicesFilter<Value extends string>({
  label,
  placeholder,
  options,
  value,
  onChange,
}: {
  label: string
  placeholder: string
  options: { value: Value; label: string }[]
  value: Value[]
  onChange: (value: Value[]) => void
}) {
  const selected = options.filter((option) => value.includes(option.value))
  const applied = selected.length > 0

  return (
    <FilterPill applied={applied}>
      <Combobox
        items={options}
        multiple
        value={selected}
        onValueChange={(next: { value: Value; label: string }[]) =>
          onChange(next.map((option) => option.value))
        }
        itemToStringLabel={(option: { value: Value; label: string }) => option.label}
      >
        <ComboboxTrigger showIcon={false} render={<FilterPillTrigger />}>
          <FilterPillLabel>{label}</FilterPillLabel>
          {applied ? (
            <>
              <FilterPillValue>
                {selected
                  .slice(0, 2)
                  .map((option) => option.label)
                  .join(', ')}
              </FilterPillValue>
              {selected.length > 2 ? <FilterPillMore>+{selected.length - 2}</FilterPillMore> : null}
            </>
          ) : null}
        </ComboboxTrigger>
        <ComboboxContent className="w-56">
          <ComboboxInput placeholder={placeholder} showTrigger={false} />
          <ComboboxEmpty>No match</ComboboxEmpty>
          <ComboboxList>
            {(option: { value: Value; label: string }) => (
              <ComboboxItem key={option.value} value={option}>
                {option.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {applied ? (
        <FilterPillClear aria-label={`Clear ${label}`} onClick={() => onChange([])} />
      ) : null}
    </FilterPill>
  )
}

/** One value of a `ChoiceFilter`. A person has initials for its avatar. */
type ChoiceOption = { value: string; label: string; initials?: string }

/** A group of values; a group with no label comes first and has no heading. */
type ChoiceGroup = { label: string | null; options: ChoiceOption[] }

/**
 * A filter of one value: the pill opens a combobox with a search field and
 * the values in groups.
 */
function ChoiceFilter({
  label,
  placeholder,
  groups,
  value,
  onChange,
}: {
  label: string
  placeholder: string
  groups: ChoiceGroup[]
  value: string | null
  onChange: (value: string | null) => void
}) {
  const items = React.useMemo(
    () => groups.map((group) => ({ value: group.label ?? '', items: group.options, group })),
    [groups]
  )
  const current =
    groups.flatMap((group) => group.options).find((option) => option.value === value) ?? null

  return (
    <FilterPill applied={current !== null}>
      <Combobox
        items={items}
        value={current}
        onValueChange={(option: ChoiceOption | null) => onChange(option?.value ?? null)}
        itemToStringLabel={(option: ChoiceOption) => option.label}
      >
        <ComboboxTrigger showIcon={false} render={<FilterPillTrigger />}>
          <FilterPillLabel>{label}</FilterPillLabel>
          {current === null ? null : <FilterPillValue>{current.label}</FilterPillValue>}
        </ComboboxTrigger>
        <ComboboxContent className="w-64">
          <ComboboxInput placeholder={placeholder} showTrigger={false} />
          <ComboboxEmpty>No match</ComboboxEmpty>
          <ComboboxList>
            {(item: (typeof items)[number]) => (
              <ComboboxGroup key={item.value} items={item.items}>
                {item.group.label === null ? null : (
                  <ComboboxLabel>{item.group.label}</ComboboxLabel>
                )}
                <ComboboxCollection>
                  {(option: ChoiceOption) => (
                    <ComboboxItem key={option.value} value={option}>
                      {option.initials === undefined ? null : (
                        <Avatar size="sm">
                          <AvatarFallback>{option.initials}</AvatarFallback>
                        </Avatar>
                      )}
                      {option.label}
                    </ComboboxItem>
                  )}
                </ComboboxCollection>
              </ComboboxGroup>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {current === null ? null : (
        <FilterPillClear aria-label={`Clear ${label}`} onClick={() => onChange(null)} />
      )}
    </FilterPill>
  )
}

/*
 * The values of the Assignee filter: "Me" and "Unassigned" first, then the
 * teams, then the people. A value is "me", "unassigned", "team:<name>" or
 * "agent:<id>".
 */
const assigneeGroups: ChoiceGroup[] = [
  {
    label: null,
    options: [
      { value: 'me', label: 'Me' },
      { value: 'unassigned', label: 'Unassigned' },
    ],
  },
  { label: 'Teams', options: teams.map((team) => ({ value: `team:${team}`, label: team })) },
  {
    label: 'People',
    options: agents.map((agent) => ({
      value: `agent:${agent.id}`,
      label: agent.name,
      initials: initialsOf(agent.name),
    })),
  },
]

function matchesAssignee(ticket: Ticket, value: string | null): boolean {
  if (value === null) {
    return true
  }
  if (value === 'me') {
    return ticket.assignee === ME
  }
  if (value === 'unassigned') {
    return ticket.assignee === null
  }
  if (value.startsWith('team:')) {
    return ticket.group === value.slice('team:'.length)
  }
  return ticket.assignee === value.slice('agent:'.length)
}

const organizationGroups: ChoiceGroup[] = [
  {
    label: null,
    options: companies.map((company) => ({ value: company.id, label: company.name })),
  },
]

/* Cells */

function TicketCell({ ticket }: { ticket: Ticket }) {
  const channel = channels.find((item) => item.value === ticket.channel)?.label ?? ticket.channel

  return (
    <>
      <TableCellTitle render={<a href="#" />}>{ticket.subject}</TableCellTitle>
      <TableCellDescription>
        #{ticket.id} · {channel}
      </TableCellDescription>
    </>
  )
}

function RequesterCell({ ticket }: { ticket: Ticket }) {
  const person = personOf(ticket.requester)
  const company = companyOf(ticket.company)
  const name = person?.name ?? person?.email ?? 'Unknown'

  return (
    <TableCellMedia>
      <Avatar size="sm">
        <AvatarFallback>{initialsOf(name)}</AvatarFallback>
      </Avatar>
      <TableCellTitle>{name}</TableCellTitle>
      <TableCellDescription>{company?.name ?? 'No organization'}</TableCellDescription>
    </TableCellMedia>
  )
}

function AssigneeCell({ ticket }: { ticket: Ticket }) {
  const agent = agentOf(ticket.assignee)
  if (agent === null) {
    return <TableCellEmpty>Unassigned</TableCellEmpty>
  }

  return (
    <TableCellMedia>
      <Avatar size="sm">
        <AvatarFallback>{initialsOf(agent.name)}</AvatarFallback>
      </Avatar>
      <TableCellTitle>{agent.name}</TableCellTitle>
    </TableCellMedia>
  )
}

function PriorityCell({ priority }: { priority: TicketPriority | null }) {
  if (priority === null) {
    return <TableCellEmpty>—</TableCellEmpty>
  }
  const item = priorities.find((option) => option.value === priority)
  return <IndicatorText tone={item?.tone}>{item?.label}</IndicatorText>
}

function RowMenu({ ticket }: { ticket: Ticket }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ticket ${ticket.id}`} />
        }
      >
        <Icon name="more" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-40">
        <DropdownMenuItem>Assign to me</DropdownMenuItem>
        <DropdownMenuItem>Merge into another ticket</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">Mark as spam</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The order of the rows: the nearest SLA target first, then the latest update. */
function bySla(a: Ticket, b: Ticket): number {
  if (a.slaDueAt !== b.slaDueAt) {
    if (a.slaDueAt === null) {
      return 1
    }
    if (b.slaDueAt === null) {
      return -1
    }
    return Date.parse(a.slaDueAt) - Date.parse(b.slaDueAt)
  }
  return Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
}

/* The page */

function TicketsPage({
  rows: allRows,
  counts,
  initialSelection = 0,
}: {
  rows: Ticket[]
  counts: Record<Segment, number>
  initialSelection?: number
}) {
  const [segment, setSegment] = React.useState<Segment>('open')
  const [assignee, setAssignee] = React.useState<string | null>(null)
  const [priority, setPriority] = React.useState<TicketPriority[]>([])
  const [channel, setChannel] = React.useState<Ticket['channel'][]>([])
  const [organization, setOrganization] = React.useState<string | null>(null)
  const [text, setText] = React.useState('')
  const [page, setPage] = React.useState(1)
  const [selected, setSelected] = React.useState<Set<number>>(
    () =>
      new Set(
        allRows
          .filter((ticket) => statusCategory[ticket.status] === 'open')
          .sort(bySla)
          .slice(0, initialSelection)
          .map((ticket) => ticket.id)
      )
  )
  const [allSelected, setAllSelected] = React.useState(false)

  const applied =
    assignee !== null ||
    priority.length > 0 ||
    channel.length > 0 ||
    organization !== null ||
    text !== ''
  const count = counts[segment]
  const noun = segments.find((item) => item.value === segment)?.label.toLowerCase() ?? ''
  const rows = allRows
    .filter((ticket) => statusCategory[ticket.status] === segment)
    .filter(
      (ticket) =>
        matchesAssignee(ticket, assignee) &&
        (priority.length === 0 ||
          (ticket.priority !== null && priority.includes(ticket.priority))) &&
        (channel.length === 0 || channel.includes(ticket.channel)) &&
        (organization === null || ticket.company === organization) &&
        (text === '' ||
          ticket.subject.toLowerCase().includes(text.toLowerCase()) ||
          String(ticket.id).includes(text))
    )
    .sort(bySla)
  // With no filter, the segment holds all the tickets that the desk counts,
  // on more pages than the fixture has rows for.
  const total = applied ? rows.length : count
  const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const pageSelected = visible.length > 0 && visible.every((ticket) => selected.has(ticket.id))
  const selecting = selected.size > 0 || allSelected
  const selectedCount = allSelected ? total : selected.size

  function clearSelection() {
    setSelected(new Set())
    setAllSelected(false)
  }

  function clearFilters() {
    setAssignee(null)
    setPriority([])
    setChannel([])
    setOrganization(null)
    setText('')
    setPage(1)
  }

  function toggle(id: number, checked: boolean) {
    const next = new Set(selected)
    if (checked) {
      next.add(id)
    } else {
      next.delete(id)
    }
    setAllSelected(false)
    setSelected(next)
  }

  /** Sets a filter, and goes back to the first page. */
  function filter<Value>(set: (value: Value) => void) {
    return (value: Value) => {
      set(value)
      setPage(1)
      clearSelection()
    }
  }

  return (
    <SupportDeskShell page="tickets" crumbs={[{ label: 'Tickets' }]}>
      <PageHeader>
        <PageHeaderTitle>Tickets</PageHeaderTitle>
        <PageHeaderActions>
          <Button>New ticket</Button>
        </PageHeaderActions>
      </PageHeader>
      <Section>
        <SectionContent>
          <FilterBar>
            <ChoiceFilter
              label="Assignee"
              placeholder="Search people and teams"
              groups={assigneeGroups}
              value={assignee}
              onChange={filter(setAssignee)}
            />
            <ChoicesFilter
              label="Priority"
              placeholder="Search priorities"
              options={priorities}
              value={priority}
              onChange={filter(setPriority)}
            />
            <ChoicesFilter
              label="Channel"
              placeholder="Search channels"
              options={channels}
              value={channel}
              onChange={filter(setChannel)}
            />
            <ChoiceFilter
              label="Organization"
              placeholder="Search organizations"
              groups={organizationGroups}
              value={organization}
              onChange={filter(setOrganization)}
            />
            <TextFilter
              label="Subject or id"
              placeholder="webhook"
              value={text}
              onChange={filter(setText)}
            />
            {applied ? <FilterClearAll onClick={clearFilters} /> : null}
          </FilterBar>
          <SegmentedControl
            aria-label="Ticket status"
            value={segment}
            onValueChange={(value) => {
              setSegment(value as Segment)
              setPage(1)
              clearSelection()
            }}
          >
            {segments.map((item) => (
              <SegmentedControlItem key={item.value} value={item.value}>
                <Indicator tone={item.tone} />
                {item.label}
                <SegmentedControlCount>{formatCount(counts[item.value])}</SegmentedControlCount>
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <TableFrame>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableSelectionHead sticky>
                    <Checkbox
                      aria-label="Select all tickets on this page"
                      checked={pageSelected || allSelected}
                      indeterminate={selecting && !pageSelected && !allSelected}
                      disabled={visible.length === 0}
                      onCheckedChange={(checked) => {
                        setAllSelected(false)
                        setSelected(
                          checked ? new Set(visible.map((ticket) => ticket.id)) : new Set()
                        )
                      }}
                    />
                  </TableSelectionHead>
                  <TableHead sticky>
                    Ticket
                    {selecting ? (
                      <SelectionBar aria-label="Actions for the selected tickets">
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
                                setSelected(new Set(visible.map((ticket) => ticket.id)))
                                setAllSelected(true)
                              }}
                            >
                              Select all {formatCount(total)} {noun} tickets
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={clearSelection}>
                              Clear selection
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <Button variant="outline" size="sm">
                          Assign
                        </Button>
                        <Button variant="outline" size="sm">
                          Status
                        </Button>
                        <Button variant="outline" size="sm">
                          Priority
                        </Button>
                        {selectedCount > 1 ? (
                          <Button variant="outline" size="sm">
                            Merge
                          </Button>
                        ) : null}
                        <Button variant="destructive-outline" size="sm">
                          Mark as spam
                        </Button>
                      </SelectionBar>
                    ) : null}
                  </TableHead>
                  <TableHead>Requester</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Assignee</TableHead>
                  <TableHead>SLA</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9}>
                      <Empty>
                        <EmptyHeader>
                          <EmptyTitle>No {noun} tickets</EmptyTitle>
                          <EmptyDescription>
                            {applied
                              ? `No ${noun} ticket matches the filters.`
                              : 'Tickets from email, chat and the web form show here.'}
                          </EmptyDescription>
                        </EmptyHeader>
                      </Empty>
                    </TableCell>
                  </TableRow>
                ) : (
                  visible.map((ticket) => (
                    <TableRow
                      key={ticket.id}
                      data-state={selected.has(ticket.id) || allSelected ? 'selected' : undefined}
                    >
                      <TableSelectionCell sticky>
                        <Checkbox
                          aria-label={`Select ticket ${ticket.id}`}
                          checked={selected.has(ticket.id) || allSelected}
                          onCheckedChange={(checked) => toggle(ticket.id, checked)}
                        />
                      </TableSelectionCell>
                      <TableCell sticky>
                        <TicketCell ticket={ticket} />
                      </TableCell>
                      <TableCell>
                        <RequesterCell ticket={ticket} />
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[statusCategory[ticket.status]]}>
                          {statusLabels[ticket.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <PriorityCell priority={ticket.priority} />
                      </TableCell>
                      <TableCell>
                        <AssigneeCell ticket={ticket} />
                      </TableCell>
                      <TableCell>
                        <SlaChip ticket={ticket} />
                      </TableCell>
                      <TableCell>
                        <TimeCell iso={ticket.updatedAt} />
                      </TableCell>
                      <TableCell className="text-right">
                        <RowMenu ticket={ticket} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            <TablePages page={page} total={total} noun={`${noun} tickets`} onPage={setPage} />
          </TableFrame>
        </SectionContent>
      </Section>
    </SupportDeskShell>
  )
}

/* The data of the three states */

function countsOf(rows: Ticket[]): Record<Segment, number> {
  const counts: Record<Segment, number> = { 'open': 0, 'pending': 0, 'on-hold': 0, 'solved': 0 }
  for (const ticket of rows) {
    const category = statusCategory[ticket.status]
    if (category !== 'spam') {
      counts[category] += 1
    }
  }
  return counts
}

/*
 * The extreme page makes its rows inside, so the story gives no rows as a
 * prop. Storybook writes the props of the element that a story returns into
 * its code snippet, and 1,012 tickets as JSX text stall the manager.
 */
function ExtremeTicketsPage() {
  const rows = React.useMemo(() => [...tickets, ...manyTickets(1_000)], [])
  return <TicketsPage rows={rows} counts={extremeCounts} initialSelection={3} />
}

const meta = {
  title: 'Screens/Support Desk/Tickets',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** A desk with no tickets yet: every segment counts zero. */
export const FirstRun: Story = {
  render: () => <TicketsPage rows={[]} counts={countsOf([])} />,
}

/**
 * A small desk: twelve tickets in most statuses, with an SLA breached, one
 * due soon, long subjects and names in several languages.
 */
export const Usual: Story = {
  render: () => <TicketsPage rows={tickets} counts={countsOf(tickets)} />,
}

/** A desk with 48,000 tickets. Three open tickets are selected. */
export const Extreme: Story = {
  render: () => <ExtremeTicketsPage />,
}
