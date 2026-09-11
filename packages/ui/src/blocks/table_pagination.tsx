/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import {
  buttonVariants,
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@backlit/design-system'
import type { TableNode } from '@backlit/contract'

import { pageOf, setStateValue } from '../search_state.ts'
import { useDialogIndex } from '../context.ts'
import { useSearchParams, useStateControl } from '../hooks.ts'

/**
 * The pagination row under a table: the range read on the left, the previous
 * and next controls on the right.
 *
 * The current page comes off the URL ([[0141]]), the way filter controls
 * read their values; the node supplies what the URL cannot — the page size
 * and the total. With a total the range reads "1–50 of 120" and the last
 * page is known; without one the row reads "Page 3" and a short page —
 * fewer rows than one page holds — marks the last page.
 *
 * A move writes the page under the member's keyword and scope ([[0124]]),
 * through the synchronizer. Page one removes the key, so the default state
 * leaves no residue in the URL. Pagination is result-dependent state
 * ([[0126]]): its own write resets nothing, and its registration is what a
 * sort or filter write resets.
 */
export function TablePagination({
  pagination,
  rowCount,
}: {
  pagination: NonNullable<TableNode['pagination']>
  rowCount: number
}): React.ReactElement {
  const search = useSearchParams()
  const dialog = useDialogIndex()
  const synchronizer = useStateControl(pagination)

  const { perPage, total } = pagination
  const page = pageOf(search, pagination.keyword, pagination.zone, pagination.param)
  const lastKnown = total !== undefined ? Math.max(1, Math.ceil(total / perPage)) : undefined
  const atEnd = lastKnown !== undefined ? page >= lastKnown : rowCount < perPage

  const goTo = (next: number) => {
    synchronizer.write(
      pagination,
      setStateValue(
        search,
        pagination.keyword,
        pagination.zone,
        pagination.param,
        next <= 1 ? '' : String(next)
      ),
      dialog
    )
  }

  const range =
    total !== undefined
      ? total === 0
        ? 'No records'
        : `${(page - 1) * perPage + 1}–${Math.min(page * perPage, total)} of ${total}`
      : `Page ${page}`

  // A render override skips PaginationLink's own button styling, so the
  // variant classes ride in explicitly.
  const controlClass = buttonVariants({ size: 'default', variant: 'ghost' })

  return (
    <div className="flex items-center justify-between gap-4 pt-3">
      <p className="text-muted-foreground text-sm tabular-nums">{range}</p>
      <Pagination className="mx-0 w-auto justify-end">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              render={<button type="button" disabled={page <= 1} />}
              className={controlClass}
              onClick={() => goTo(page - 1)}
            />
          </PaginationItem>
          <PaginationItem>
            <PaginationNext
              render={<button type="button" disabled={atEnd} />}
              className={controlClass}
              onClick={() => goTo(page + 1)}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}
