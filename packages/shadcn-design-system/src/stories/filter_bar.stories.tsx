import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { parseDate } from '@internationalized/date'

import { RangeCalendar } from '../components/ui/calendar.tsx'
import { Checkbox } from '../components/ui/checkbox.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown_menu.tsx'
import { Field, FieldLabel } from '../components/ui/field.tsx'
import {
  FilterBar,
  FilterClearAll,
  FilterPanelBody,
  FilterPanelCount,
  FilterPanelGroup,
  FilterPanelGroupClear,
  FilterPanelGroupHeader,
  FilterPanelGroupTitle,
  FilterPanelTrigger,
  FilterPeriod,
  FilterPeriodNext,
  FilterPeriodPrevious,
  FilterPeriodTrigger,
  FilterPill,
  FilterPillCheckbox,
  FilterPillClear,
  FilterPillLabel,
  FilterPillMore,
  FilterPillTrigger,
  FilterPillValue,
} from '../components/ui/filter_bar.tsx'
import { Input } from '../components/ui/input.tsx'
import { InputGroup, InputGroupAddon, InputGroupInput } from '../components/ui/input_group.tsx'
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover.tsx'
import { RadioGroup, RadioGroupItem } from '../components/ui/radio_group.tsx'
import { Separator } from '../components/ui/separator.tsx'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '../components/ui/sheet.tsx'
import { Slider } from '../components/ui/slider.tsx'
import { queues, type JobState } from './screens/fixtures/job_queue.ts'
import { MagnifyingGlassIcon } from './story_icons.tsx'

const jobStates: { value: JobState; label: string }[] = [
  { value: 'waiting', label: 'Waiting' },
  { value: 'waiting-children', label: 'Waiting for children' },
  { value: 'prioritized', label: 'Prioritized' },
  { value: 'delayed', label: 'Delayed' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'paused', label: 'Paused' },
  { value: 'stalled', label: 'Stalled' },
]

/** The two ends of a number range. `null` keeps that end open. */
type NumberRange = [number | null, number | null]

/** A date range: a preset, or two dates from the calendar. */
type DateRange = { preset: string } | { start: string; end: string } | null

type Filters = {
  state: JobState[]
  queue: string | null
  name: string
  worker: string
  attempts: NumberRange
  finished: DateRange
  retried: boolean
}

const emptyFilters: Filters = {
  state: [],
  queue: null,
  name: '',
  worker: '',
  attempts: [null, null],
  finished: null,
  retried: false,
}

/** The presets count back from the day the fixtures were taken, 28 September 2026. */
const datePresets: { label: string; start: string; end: string }[] = [
  { label: 'Today', start: '2026-09-28', end: '2026-09-28' },
  { label: 'Last 7 days', start: '2026-09-22', end: '2026-09-28' },
  { label: 'Last 30 days', start: '2026-08-30', end: '2026-09-28' },
  { label: 'This month', start: '2026-09-01', end: '2026-09-28' },
]

const shortDate = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short' })

function formatDateRange(value: DateRange): string | null {
  if (value === null) {
    return null
  }
  if ('preset' in value) {
    return value.preset
  }
  const start = shortDate.format(parseDate(value.start).toDate('UTC'))
  const end = shortDate.format(parseDate(value.end).toDate('UTC'))
  return start === end ? start : `${start} – ${end}`
}

function getDateBounds(value: DateRange): { start: string; end: string } | null {
  if (value === null) {
    return null
  }
  if ('preset' in value) {
    return datePresets.find((preset) => preset.label === value.preset) ?? null
  }
  return value
}

function formatRange([low, high]: NumberRange): string | null {
  if (low !== null && high !== null) {
    return low === high ? String(low) : `${low}–${high}`
  }
  if (low !== null) {
    return `≥ ${low}`
  }
  if (high !== null) {
    return `≤ ${high}`
  }
  return null
}

function parseEnd(text: string): number | null {
  return text === '' || Number.isNaN(Number(text)) ? null : Number(text)
}

function countApplied(filters: Filters): number {
  return [
    filters.state.length > 0,
    filters.queue !== null,
    filters.name !== '',
    filters.worker !== '',
    formatRange(filters.attempts) !== null,
    filters.finished !== null,
    filters.retried,
  ].filter(Boolean).length
}

/*
 * The controls. A pill shows each one in a popover, and the panel shows each
 * one open in place, so the two modes set a filter the same way.
 */

/** A select filter that takes many values: a checkbox for each value. */
function StateControl({
  value,
  onChange,
}: {
  value: JobState[]
  onChange: (value: JobState[]) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      {jobStates.map((state) => (
        <Field key={state.value} orientation="horizontal">
          <Checkbox
            checked={value.includes(state.value)}
            onCheckedChange={(checked) =>
              onChange(
                checked ? [...value, state.value] : value.filter((item) => item !== state.value)
              )
            }
          />
          <FieldLabel className="font-normal">{state.label}</FieldLabel>
        </Field>
      ))}
    </div>
  )
}

/** A select filter that takes one value: a radio for each value. */
function QueueControl({
  value,
  onChange,
}: {
  value: string | null
  onChange: (value: string | null) => void
}) {
  return (
    <RadioGroup
      aria-label="Queue"
      value={value ?? ''}
      onValueChange={(next) => onChange(String(next))}
    >
      {queues.map((queue) => (
        <Field key={queue.name} orientation="horizontal">
          <RadioGroupItem value={queue.name} />
          <FieldLabel className="min-w-0 font-normal wrap-anywhere">{queue.name}</FieldLabel>
        </Field>
      ))}
    </RadioGroup>
  )
}

/** A text filter: a field that applies the value as the person types. */
function TextControl({
  label,
  placeholder,
  value,
  onChange,
  inputRef,
}: {
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  inputRef?: React.Ref<HTMLInputElement>
}) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <MagnifyingGlassIcon />
      </InputGroupAddon>
      <InputGroupInput
        ref={inputRef}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </InputGroup>
  )
}

/**
 * A number-range filter: a slider and two fields. Either end can stay open.
 * An open end puts its thumb at the end of the scale.
 */
function NumberRangeControl({
  label,
  min,
  max,
  value,
  onChange,
}: {
  label: string
  min: number
  max: number
  value: NumberRange
  onChange: (value: NumberRange) => void
}) {
  const [low, high] = value

  return (
    <div className="flex flex-col gap-4">
      <Slider
        aria-label={label}
        min={min}
        max={max}
        value={[low ?? min, high ?? max]}
        onValueChange={(next) => {
          const [from = min, to = max] = next as readonly number[]
          onChange([from === min ? null : from, to === max ? null : to])
        }}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel>Min</FieldLabel>
          <Input
            type="number"
            min={min}
            max={max}
            placeholder={String(min)}
            value={low ?? ''}
            onChange={(event) => onChange([parseEnd(event.target.value), high])}
          />
        </Field>
        <Field>
          <FieldLabel>Max</FieldLabel>
          <Input
            type="number"
            min={min}
            max={max}
            placeholder={String(max)}
            value={high ?? ''}
            onChange={(event) => onChange([low, parseEnd(event.target.value)])}
          />
        </Field>
      </div>
    </div>
  )
}

/**
 * A date-range filter: the presets, then a calendar for a custom range. The
 * calendar shows the range of a chosen preset, and a range picked in the
 * calendar clears the preset.
 */
function DateRangeControl({
  label,
  value,
  onChange,
}: {
  label: string
  value: DateRange
  onChange: (value: DateRange) => void
}) {
  const bounds = getDateBounds(value)

  return (
    <div className="flex flex-col gap-3">
      <RadioGroup
        aria-label={`${label} presets`}
        value={value !== null && 'preset' in value ? value.preset : ''}
        onValueChange={(preset) => onChange({ preset: String(preset) })}
      >
        {datePresets.map((preset) => (
          <Field key={preset.label} orientation="horizontal">
            <RadioGroupItem value={preset.label} />
            <FieldLabel className="font-normal">{preset.label}</FieldLabel>
          </Field>
        ))}
      </RadioGroup>
      <Separator />
      <RangeCalendar
        aria-label={label}
        defaultFocusedValue={parseDate(bounds?.end ?? '2026-09-28')}
        value={
          bounds === null ? null : { start: parseDate(bounds.start), end: parseDate(bounds.end) }
        }
        onChange={(range) => onChange({ start: range.start.toString(), end: range.end.toString() })}
      />
    </div>
  )
}

/* The inline mode: one pill for each filter. */

function StateFilter({
  value,
  onChange,
}: {
  value: JobState[]
  onChange: (value: JobState[]) => void
}) {
  const labels = jobStates.filter((state) => value.includes(state.value)).map((s) => s.label)
  const applied = labels.length > 0

  return (
    <FilterPill applied={applied}>
      <Popover>
        <PopoverTrigger render={<FilterPillTrigger />}>
          <FilterPillLabel>Status</FilterPillLabel>
          {applied ? (
            <>
              <FilterPillValue>{labels.slice(0, 2).join(', ')}</FilterPillValue>
              {labels.length > 2 ? <FilterPillMore>+{labels.length - 2}</FilterPillMore> : null}
            </>
          ) : null}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-56 p-3">
          <StateControl value={value} onChange={onChange} />
        </PopoverContent>
      </Popover>
      {applied ? <FilterPillClear aria-label="Clear Status" onClick={() => onChange([])} /> : null}
    </FilterPill>
  )
}

function QueueFilter({
  value,
  onChange,
}: {
  value: string | null
  onChange: (value: string | null) => void
}) {
  return (
    <FilterPill applied={value !== null}>
      <Popover>
        <PopoverTrigger render={<FilterPillTrigger />}>
          <FilterPillLabel>Queue</FilterPillLabel>
          {value === null ? null : <FilterPillValue>{value}</FilterPillValue>}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 p-3">
          <QueueControl value={value} onChange={onChange} />
        </PopoverContent>
      </Popover>
      {value === null ? null : (
        <FilterPillClear aria-label="Clear Queue" onClick={() => onChange(null)} />
      )}
    </FilterPill>
  )
}

function TextFilter({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
}) {
  const applied = value !== ''
  const inputRef = React.useRef<HTMLInputElement>(null)

  return (
    <FilterPill applied={applied}>
      <Popover>
        <PopoverTrigger render={<FilterPillTrigger />}>
          <FilterPillLabel>{label}</FilterPillLabel>
          {applied ? <FilterPillValue>“{value}”</FilterPillValue> : null}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64 p-2" initialFocus={inputRef}>
          <TextControl
            label={label}
            placeholder={placeholder}
            value={value}
            onChange={onChange}
            inputRef={inputRef}
          />
        </PopoverContent>
      </Popover>
      {applied ? (
        <FilterPillClear aria-label={`Clear ${label}`} onClick={() => onChange('')} />
      ) : null}
    </FilterPill>
  )
}

function NumberRangeFilter({
  label,
  min,
  max,
  value,
  onChange,
}: {
  label: string
  min: number
  max: number
  value: NumberRange
  onChange: (value: NumberRange) => void
}) {
  const text = formatRange(value)

  return (
    <FilterPill applied={text !== null}>
      <Popover>
        <PopoverTrigger render={<FilterPillTrigger />}>
          <FilterPillLabel>{label}</FilterPillLabel>
          {text === null ? null : <FilterPillValue>{text}</FilterPillValue>}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64 p-4">
          <NumberRangeControl label={label} min={min} max={max} value={value} onChange={onChange} />
        </PopoverContent>
      </Popover>
      {text === null ? null : (
        <FilterPillClear aria-label={`Clear ${label}`} onClick={() => onChange([null, null])} />
      )}
    </FilterPill>
  )
}

function DateRangeFilter({
  label,
  value,
  onChange,
}: {
  label: string
  value: DateRange
  onChange: (value: DateRange) => void
}) {
  const text = formatDateRange(value)

  return (
    <FilterPill applied={text !== null}>
      <Popover>
        <PopoverTrigger render={<FilterPillTrigger />}>
          <FilterPillLabel>{label}</FilterPillLabel>
          {text === null ? null : <FilterPillValue>{text}</FilterPillValue>}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-3">
          <DateRangeControl label={label} value={value} onChange={onChange} />
        </PopoverContent>
      </Popover>
      {text === null ? null : (
        <FilterPillClear aria-label={`Clear ${label}`} onClick={() => onChange(null)} />
      )}
    </FilterPill>
  )
}

/** A toggle filter: a click sets it, and there is no popover. */
function ToggleFilter({
  label,
  value,
  onChange,
}: {
  label: string
  value: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <FilterPill applied={value}>
      <FilterPillCheckbox checked={value} onCheckedChange={onChange}>
        {label}
      </FilterPillCheckbox>
    </FilterPill>
  )
}

/* The period stepper. */

const periodUnits = ['day', 'week', 'month', 'quarter', 'year'] as const
type PeriodUnit = (typeof periodUnits)[number]

const dayMonth = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})
const monthYear = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/**
 * The name of a period, counted from 28 September 2026, the day the fixtures
 * were taken. That day is a Monday, so it starts its week.
 */
function formatPeriod(unit: PeriodUnit, offset: number): string {
  switch (unit) {
    case 'day':
      if (offset === 0) return 'Today'
      if (offset === -1) return 'Yesterday'
      return dayMonth.format(new Date(Date.UTC(2026, 8, 28 + offset)))
    case 'week':
      if (offset === 0) return 'This week'
      return `Week of ${dayMonth.format(new Date(Date.UTC(2026, 8, 28 + offset * 7)))}`
    case 'month':
      return monthYear.format(new Date(Date.UTC(2026, 8 + offset, 1)))
    case 'quarter': {
      const index = 2 + offset
      return `Q${(((index % 4) + 4) % 4) + 1} ${2026 + Math.floor(index / 4)}`
    }
    case 'year':
      return String(2026 + offset)
  }
}

/**
 * The period stepper: the arrows step one unit, and the label opens the menu
 * of units. A change of unit goes back to the current period. There is no
 * next step after the current period, because it has no data yet.
 */
function PeriodFilter() {
  const [unit, setUnit] = React.useState<PeriodUnit>('month')
  const [offset, setOffset] = React.useState(0)

  return (
    <FilterPeriod aria-label="Period">
      <FilterPeriodPrevious
        aria-label={`Previous ${unit}`}
        onClick={() => setOffset((current) => current - 1)}
      />
      <DropdownMenu>
        <DropdownMenuTrigger render={<FilterPeriodTrigger />}>
          {formatPeriod(unit, offset)}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-40">
          <DropdownMenuRadioGroup
            value={unit}
            onValueChange={(next) => {
              setUnit(next as PeriodUnit)
              setOffset(0)
            }}
          >
            {periodUnits.map((item) => (
              <DropdownMenuRadioItem key={item} value={item}>
                {item[0]?.toUpperCase()}
                {item.slice(1)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <FilterPeriodNext
        aria-label={`Next ${unit}`}
        disabled={offset === 0}
        onClick={() => setOffset((current) => current + 1)}
      />
    </FilterPeriod>
  )
}

/* The two modes. */

function JobFilters({ initial, period = false }: { initial: Filters; period?: boolean }) {
  const [filters, setFilters] = React.useState(initial)
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((current) => ({ ...current, [key]: value }))

  return (
    <FilterBar>
      {period ? <PeriodFilter /> : null}
      <StateFilter value={filters.state} onChange={(value) => set('state', value)} />
      <QueueFilter value={filters.queue} onChange={(value) => set('queue', value)} />
      <TextFilter
        label="Job name"
        placeholder="deliver-event"
        value={filters.name}
        onChange={(value) => set('name', value)}
      />
      <TextFilter
        label="Worker"
        placeholder="worker-eu-1"
        value={filters.worker}
        onChange={(value) => set('worker', value)}
      />
      <NumberRangeFilter
        label="Attempts"
        min={0}
        max={10}
        value={filters.attempts}
        onChange={(value) => set('attempts', value)}
      />
      <DateRangeFilter
        label="Finished"
        value={filters.finished}
        onChange={(value) => set('finished', value)}
      />
      <ToggleFilter
        label="Retried"
        value={filters.retried}
        onChange={(value) => set('retried', value)}
      />
      {countApplied(filters) > 0 ? (
        <FilterClearAll onClick={() => setFilters(emptyFilters)} />
      ) : null}
    </FilterBar>
  )
}

/** One filter in the panel: the title, the clear button when it is applied, and the control. */
function PanelGroup({
  title,
  applied,
  onClear,
  children,
}: {
  title: string
  applied: boolean
  onClear: () => void
  children: React.ReactNode
}) {
  return (
    <FilterPanelGroup>
      <FilterPanelGroupHeader>
        <FilterPanelGroupTitle>{title}</FilterPanelGroupTitle>
        {applied ? <FilterPanelGroupClear aria-label={`Clear ${title}`} onClick={onClear} /> : null}
      </FilterPanelGroupHeader>
      {children}
    </FilterPanelGroup>
  )
}

/**
 * The panel mode: the row shows one button with the count of applied
 * filters, and the panel holds every filter. A filter applies as it is set,
 * so the panel has no Apply button.
 */
function JobFilterPanel({ initial, period = false }: { initial: Filters; period?: boolean }) {
  const [filters, setFilters] = React.useState(initial)
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((current) => ({ ...current, [key]: value }))
  const count = countApplied(filters)

  return (
    <FilterBar>
      {period ? <PeriodFilter /> : null}
      <Sheet>
        <SheetTrigger render={<FilterPanelTrigger />}>
          Filters
          {count > 0 ? <FilterPanelCount>{count}</FilterPanelCount> : null}
        </SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <FilterPanelBody>
            <PanelGroup
              title="Status"
              applied={filters.state.length > 0}
              onClear={() => set('state', [])}
            >
              <StateControl value={filters.state} onChange={(value) => set('state', value)} />
            </PanelGroup>
            <PanelGroup
              title="Queue"
              applied={filters.queue !== null}
              onClear={() => set('queue', null)}
            >
              <QueueControl value={filters.queue} onChange={(value) => set('queue', value)} />
            </PanelGroup>
            <PanelGroup
              title="Job name"
              applied={filters.name !== ''}
              onClear={() => set('name', '')}
            >
              <TextControl
                label="Job name"
                placeholder="deliver-event"
                value={filters.name}
                onChange={(value) => set('name', value)}
              />
            </PanelGroup>
            <PanelGroup
              title="Worker"
              applied={filters.worker !== ''}
              onClear={() => set('worker', '')}
            >
              <TextControl
                label="Worker"
                placeholder="worker-eu-1"
                value={filters.worker}
                onChange={(value) => set('worker', value)}
              />
            </PanelGroup>
            <PanelGroup
              title="Attempts"
              applied={formatRange(filters.attempts) !== null}
              onClear={() => set('attempts', [null, null])}
            >
              <NumberRangeControl
                label="Attempts"
                min={0}
                max={10}
                value={filters.attempts}
                onChange={(value) => set('attempts', value)}
              />
            </PanelGroup>
            <PanelGroup
              title="Finished"
              applied={filters.finished !== null}
              onClear={() => set('finished', null)}
            >
              <DateRangeControl
                label="Finished"
                value={filters.finished}
                onChange={(value) => set('finished', value)}
              />
            </PanelGroup>
            <PanelGroup
              title="Retried"
              applied={filters.retried}
              onClear={() => set('retried', false)}
            >
              <Field orientation="horizontal">
                <Checkbox
                  checked={filters.retried}
                  onCheckedChange={(checked) => set('retried', checked)}
                />
                <FieldLabel className="font-normal">Only jobs that were retried</FieldLabel>
              </Field>
            </PanelGroup>
          </FilterPanelBody>
          <SheetFooter className="flex-row items-center justify-between sm:justify-between">
            <span className="text-sm text-muted-foreground">
              {count === 0 ? 'No filters applied' : `${count} applied`}
            </span>
            {count > 0 ? <FilterClearAll onClick={() => setFilters(emptyFilters)} /> : null}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </FilterBar>
  )
}

const appliedFilters: Filters = {
  state: ['failed', 'stalled', 'delayed'],
  queue: 'imports:shopify-catalog-sync-for-large-merchants-over-50k-skus',
  name: 'deliver-event',
  worker: '',
  attempts: [3, null],
  finished: { preset: 'Last 7 days' },
  retried: true,
}

const meta = {
  title: 'UI/Filter Bar',
  component: FilterBar,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof FilterBar>

export default meta
type Story = StoryObj<typeof meta>

/** No filter is applied: each pill is dashed, and there is no "Clear all". */
export const Empty: Story = {
  render: () => <JobFilters initial={emptyFilters} />,
}

/**
 * Some filters are applied. Status holds three values, so the pill shows two
 * and "+1". The long queue name is cut. Retried is a toggle.
 */
export const Applied: Story = {
  render: () => (
    <div className="max-w-4xl">
      <JobFilters initial={appliedFilters} />
    </div>
  ),
}

/**
 * A page that reports over time, such as an overview, has a period. The
 * stepper is first in the row and is always set.
 */
export const WithPeriod: Story = {
  render: () => (
    <div className="max-w-4xl">
      <JobFilters
        period
        initial={{ ...emptyFilters, state: ['failed'], queue: 'webhooks.stripe.deliver' }}
      />
    </div>
  ),
}

/** In a narrow container the row wraps. */
export const Narrow: Story = {
  render: () => (
    <div className="max-w-sm">
      <JobFilters
        initial={{
          state: ['failed'],
          queue: 'webhooks.stripe.deliver',
          name: 'deliver-event',
          worker: 'worker-eu-1',
          attempts: [2, 5],
          finished: { start: '2026-09-14', end: '2026-09-18' },
          retried: true,
        }}
      />
    </div>
  ),
}

/**
 * The panel mode, for a page with many filters. The row shows the count of
 * applied filters only, and the panel holds every filter, open in place.
 */
export const Panel: Story = {
  render: () => <JobFilterPanel period initial={appliedFilters} />,
}
