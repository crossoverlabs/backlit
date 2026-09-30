import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { Badge } from '../components/ui/badge.tsx'
import { Button } from '../components/ui/button.tsx'
import { Checkbox } from '../components/ui/checkbox.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown_menu.tsx'
import { SelectionBar } from '../components/ui/selection_bar.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableSelectionCell,
  TableSelectionHead,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.tsx'
import { Icon } from '../icons/registry.tsx'
import { manyJobs } from './screens/fixtures/job_queue.ts'
import { formatDuration, formatRelative } from './screens/format.ts'

const TOTAL_FAILED = 2417
const failed = manyJobs(70)
  .filter((job) => job.state === 'failed')
  .slice(0, 8)

const number = new Intl.NumberFormat('en-US')
const dateTime = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/**
 * The failed jobs of a queue with row selection. While rows are selected,
 * the bar lies over the column names, and the columns keep their widths. The
 * bar goes in the first head after the checkbox. The count opens a menu that
 * selects every failed job, on all pages, or clears the selection.
 */
function FailedJobs({ initial, allPages = false }: { initial: number; allPages?: boolean }) {
  const [selected, setSelected] = React.useState<Set<string>>(
    () => new Set(failed.slice(0, initial).map((job) => job.id))
  )
  const [all, setAll] = React.useState(allPages)
  const pageSelected = selected.size === failed.length

  function toggle(id: string, checked: boolean) {
    const next = new Set(selected)
    if (checked) {
      next.add(id)
    } else {
      next.delete(id)
    }
    setAll(false)
    setSelected(next)
  }

  function selectPage(checked: boolean) {
    setAll(false)
    setSelected(checked ? new Set(failed.map((job) => job.id)) : new Set())
  }

  return (
    <TableFrame className="max-w-4xl">
      <Table>
        <TableHeader>
          <TableRow>
            <TableSelectionHead>
              <Checkbox
                aria-label="Select all jobs on this page"
                checked={pageSelected || all}
                indeterminate={selected.size > 0 && !pageSelected && !all}
                onCheckedChange={selectPage}
              />
            </TableSelectionHead>
            <TableHead>
              Job
              {selected.size > 0 || all ? (
                <SelectionBar aria-label="Actions for the selected jobs">
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>
                      {all
                        ? `All ${number.format(TOTAL_FAILED)} selected`
                        : `${selected.size} selected`}
                      <Icon name="caret-down" data-icon="inline-end" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-auto min-w-52">
                      <DropdownMenuItem
                        onClick={() => {
                          setSelected(new Set(failed.map((job) => job.id)))
                          setAll(true)
                        }}
                      >
                        Select all {number.format(TOTAL_FAILED)} failed jobs
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => selectPage(false)}>
                        Clear selection
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button variant="outline" size="sm">
                    Retry
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
                      Move
                      <Icon name="caret-down" data-icon="inline-end" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-auto min-w-40">
                      <DropdownMenuItem>To waiting</DropdownMenuItem>
                      <DropdownMenuItem>To delayed</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button variant="destructive-outline" size="sm">
                    Remove
                  </Button>
                </SelectionBar>
              ) : null}
            </TableHead>
            <TableHead>State</TableHead>
            <TableHead>Finished</TableHead>
            <TableHead className="text-right">Attempts</TableHead>
            <TableHead className="text-right">Duration</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {failed.map((job) => (
            <TableRow
              key={job.id}
              data-state={selected.has(job.id) || all ? 'selected' : undefined}
            >
              <TableSelectionCell>
                <Checkbox
                  aria-label={`Select job ${job.id}`}
                  checked={selected.has(job.id) || all}
                  onCheckedChange={(checked) => toggle(job.id, checked)}
                />
              </TableSelectionCell>
              <TableCell>
                <div className="font-medium">{job.name}</div>
                <div className="font-mono text-xs text-muted-foreground">{job.id}</div>
              </TableCell>
              <TableCell>
                <Badge variant="destructive">Failed</Badge>
              </TableCell>
              <TableCell>
                {job.finishedAt === null ? null : (
                  <>
                    <div>{formatRelative(job.finishedAt)}</div>
                    <div className="text-xs text-muted-foreground tabular-nums">
                      {dateTime.format(new Date(job.finishedAt))}
                    </div>
                  </>
                )}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {job.attemptsMade} / {job.attempts}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {job.durationMs === null ? null : formatDuration(job.durationMs)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="text-xs text-muted-foreground tabular-nums">
        1–{failed.length} of {number.format(TOTAL_FAILED)}
      </p>
    </TableFrame>
  )
}

const meta = {
  title: 'UI/Selection Bar',
  component: SelectionBar,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof SelectionBar>

export default meta
type Story = StoryObj<typeof meta>

/** No rows selected: the header row shows the column names. */
export const NoSelection: Story = {
  render: () => <FailedJobs initial={0} />,
}

/** Three rows selected. Move is a menu action, and the count opens a menu. */
export const Selected: Story = {
  render: () => <FailedJobs initial={3} />,
}

/** Every failed job selected, on all pages, from the count menu. */
export const AllSelected: Story = {
  render: () => <FailedJobs initial={8} allPages />,
}
