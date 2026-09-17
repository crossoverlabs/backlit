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
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@backlit/shadcn-design-system'
import type { TableNode } from '@backlit/contract'

import { pageOf, setStateValue } from '../search_state.ts'
import { useDialogIndex } from '../context.ts'
import { stringifySearchParams } from '../search_params.ts'
import { useSearchParams, useStateControl } from '../hooks.ts'

/** One place in the row: a page to go to, or the gap where pages are left out. */
type PageEntry = number | 'gap-start' | 'gap-end'

/**
 * The pages to draw between the two steps: the first, the last, the page you
 * are on with one on each side, and a gap wherever a run is left out.
 *
 * A short run draws every page, because a gap that hides one page saves no
 * room and takes a page away. The gaps are named rather than counted, so each
 * one has a key of its own.
 */
function pagesToShow(page: number, last: number): PageEntry[] {
  if (last <= 7) {
    return Array.from({ length: last }, (_, index) => index + 1)
  }

  const wanted = [1, page - 1, page, page + 1, last]
    .filter((candidate) => candidate >= 1 && candidate <= last)
    .sort((a, b) => a - b)

  const shown = [...new Set(wanted)]
  const entries: PageEntry[] = []
  let gaps = 0

  for (const [index, current] of shown.entries()) {
    const before = shown[index - 1]
    if (before !== undefined && current - before > 1) {
      entries.push(gaps === 0 ? 'gap-start' : 'gap-end')
      gaps += 1
    }

    entries.push(current)
  }

  return entries
}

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
 *
 * The controls are links, because every page has an address. Each one
 * carries the query string of the page it leads to, so the pointer reads it,
 * a middle press opens it in another tab, and the keyboard reaches it. The
 * press itself is answered here and the address is not followed, so the page
 * does not load again: the write goes through the synchronizer, which is
 * what folds in the dependent resets.
 *
 * A node that carries a total draws the pages between the two steps as
 * numbered links, with a gap where a run is left out. Without a total there is
 * no last page to count to, so the two steps are drawn alone.
 *
 * The address is the whole query, not the page alone. The search state a
 * host hands over is the whole query string, and a write keeps every key it
 * does not touch, so the link carries the rest of the state as it stands.
 *
 * A dialog has no address of its own: its search state rides in the entry of
 * the history, not in the address bar ([[0169]]). A control inside one
 * carries no address and answers the press alone.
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

  /** The whole search state as it stands with another page taken. */
  const paramsFor = (next: number) =>
    setStateValue(
      search,
      pagination.keyword,
      pagination.zone,
      pagination.param,
      next <= 1 ? '' : String(next)
    )

  const goTo = (next: number) => {
    synchronizer.write(pagination, paramsFor(next), dialog)
  }

  /** The address of another page, or nothing inside a dialog. */
  const hrefFor = (next: number): string | undefined =>
    dialog === undefined ? `?${stringifySearchParams(paramsFor(next))}` : undefined

  const previousHref = page > 1 ? hrefFor(page - 1) : undefined
  const nextHref = atEnd ? undefined : hrefFor(page + 1)

  const range =
    total !== undefined
      ? total === 0
        ? 'No records'
        : `${(page - 1) * perPage + 1}–${Math.min(page * perPage, total)} of ${total}`
      : `Page ${page}`

  return (
    <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex min-h-8 items-center text-xs text-muted-foreground tabular-nums">
        {range}
      </p>
      <Pagination className="mx-0 w-auto justify-end">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              {...(previousHref === undefined ? {} : { href: previousHref })}
              aria-disabled={page <= 1}
              className={page <= 1 ? 'pointer-events-none opacity-50' : undefined}
              onClick={(event) => {
                event.preventDefault()
                if (page > 1) {
                  goTo(page - 1)
                }
              }}
            />
          </PaginationItem>
          {lastKnown !== undefined &&
            pagesToShow(page, lastKnown).map((entry) => {
              if (entry === 'gap-start' || entry === 'gap-end') {
                return (
                  <PaginationItem key={entry}>
                    <PaginationEllipsis />
                  </PaginationItem>
                )
              }

              const href = hrefFor(entry)

              return (
                <PaginationItem key={entry}>
                  <PaginationLink
                    {...(href === undefined ? {} : { href })}
                    isActive={entry === page}
                    onClick={(event) => {
                      event.preventDefault()
                      if (entry !== page) {
                        goTo(entry)
                      }
                    }}
                  >
                    {entry}
                  </PaginationLink>
                </PaginationItem>
              )
            })}
          <PaginationItem>
            <PaginationNext
              {...(nextHref === undefined ? {} : { href: nextHref })}
              aria-disabled={atEnd}
              className={atEnd ? 'pointer-events-none opacity-50' : undefined}
              onClick={(event) => {
                event.preventDefault()
                if (!atEnd) {
                  goTo(page + 1)
                }
              }}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}
