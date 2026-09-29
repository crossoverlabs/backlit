import * as React from 'react'

import {
  FilterPill,
  FilterPillCheckbox,
  FilterPillClear,
  FilterPillLabel,
  FilterPillTrigger,
  FilterPillValue,
} from '../../components/ui/filter_bar.tsx'
import { InputGroup, InputGroupAddon, InputGroupInput } from '../../components/ui/input_group.tsx'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '../../components/ui/pagination.tsx'
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/popover.tsx'
import { MagnifyingGlassIcon } from '../story_icons.tsx'
import type { QueueState } from './fixtures/job_queue.ts'
import { formatCount, formatRelative } from './format.ts'

/** The parts that the job queue screens share. */

export const PAGE_SIZE = 25

/** The badge of each queue state. */
export const health: Record<
  QueueState,
  { label: string; variant: 'success' | 'secondary' | 'warning' | 'destructive' }
> = {
  'running': { label: 'Running', variant: 'success' },
  'paused': { label: 'Paused', variant: 'secondary' },
  'rate-limited': { label: 'Rate limited', variant: 'warning' },
  'no-workers': { label: 'No workers', variant: 'destructive' },
}

/** A text filter: the pill opens a field that applies as you type. */
export function TextFilter({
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
        </PopoverContent>
      </Popover>
      {applied ? (
        <FilterPillClear aria-label={`Clear ${label}`} onClick={() => onChange('')} />
      ) : null}
    </FilterPill>
  )
}

/** A toggle filter: a click sets it, and there is no popover. */
export function ToggleFilter({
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

const dateTime = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

/** A time in a cell: the relative time, and the full date below it. */
export function TimeCell({ iso }: { iso: string | null }) {
  if (iso === null) {
    return <span className="text-muted-foreground">—</span>
  }

  return (
    <>
      <div>{formatRelative(iso)}</div>
      <div className="text-xs text-muted-foreground tabular-nums">
        {dateTime.format(new Date(iso))}
      </div>
    </>
  )
}

const pageNumber = new Intl.NumberFormat('en-US')

/** The pages of a table: the first, the last, and the pages next to the current one. */
function ScreenPagination({
  page,
  pages,
  onPage,
}: {
  page: number
  pages: number
  onPage: (page: number) => void
}) {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter(
    (number) => number >= 1 && number <= pages
  )

  return (
    <Pagination className="mx-0 w-auto justify-end">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href="#"
            aria-disabled={page === 1}
            className={page === 1 ? 'pointer-events-none opacity-50' : undefined}
            onClick={() => onPage(page - 1)}
          />
        </PaginationItem>
        {shown.map((number, index) => (
          <React.Fragment key={number}>
            {index > 0 && number - (shown[index - 1] ?? number) > 1 ? (
              <PaginationItem>
                <PaginationEllipsis />
              </PaginationItem>
            ) : null}
            <PaginationItem>
              <PaginationLink href="#" isActive={number === page} onClick={() => onPage(number)}>
                {pageNumber.format(number)}
              </PaginationLink>
            </PaginationItem>
          </React.Fragment>
        ))}
        <PaginationItem>
          <PaginationNext
            href="#"
            aria-disabled={page === pages}
            className={page === pages ? 'pointer-events-none opacity-50' : undefined}
            onClick={() => onPage(page + 1)}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}

/**
 * The line under a table: the range of rows on the page and the pages.
 * `total` is the number of rows on all pages, which can be more than the
 * rows that the page holds.
 */
export function TablePages({
  page,
  total,
  noun,
  onPage,
}: {
  page: number
  total: number
  noun: string
  onPage: (page: number) => void
}) {
  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1)
  const first = (page - 1) * PAGE_SIZE + 1
  const last = Math.min(page * PAGE_SIZE, total)

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex min-h-8 items-center text-xs text-muted-foreground tabular-nums">
        {total === 0 ? `No ${noun}` : `${first}–${last} of ${formatCount(total)}`}
      </p>
      {pages > 1 ? <ScreenPagination page={page} pages={pages} onPage={onPage} /> : null}
    </div>
  )
}
