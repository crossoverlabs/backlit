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

import { useBacklit } from '../context.ts'
import { useSearchParams } from '../hooks.ts'
import { setStateValue } from '../search_state.ts'

/**
 * The pagination row under a table: the range read on the left, the previous
 * and next controls on the right.
 *
 * The node's resolved values drive everything shown ([[0021]]): the client
 * never parses the page out of the URL. With a total the range reads
 * "1–50 of 120" and the last page is known; without one the row reads
 * "Page 3" and a short page — fewer rows than one page holds — marks the
 * last page.
 *
 * A move writes the page under the `p` keyword in the member's scope
 * ([[0124]]). Page one removes the key, so the default state leaves no
 * residue in the URL. Pagination is result-dependent state ([[0126]]): its
 * own write resets nothing.
 */
export function TablePagination({
  pagination,
  rowCount,
}: {
  pagination: NonNullable<TableNode['pagination']>
  rowCount: number
}): React.ReactElement {
  const { searchParams } = useBacklit()
  const search = useSearchParams()

  const { page, perPage, total } = pagination
  const lastKnown = total !== undefined ? Math.max(1, Math.ceil(total / perPage)) : undefined
  const atEnd = lastKnown !== undefined ? page >= lastKnown : rowCount < perPage

  const goTo = (next: number) => {
    searchParams.write(
      setStateValue(search, 'p', pagination.zone, pagination.param, next <= 1 ? '' : String(next))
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
