import { asc, desc, type SQL } from 'drizzle-orm'
import type { SorterState } from '@backlit/sdk/types'
import type { AnyColumn } from 'drizzle-orm'

/**
 * The `order by` terms for a Backlit sorter state. Each sortable column
 * maps to its SQL expression, so an aggregate sorts the same way as a plain
 * column. The tie breakers come last, so the order is total and a page
 * boundary cannot repeat or drop a row.
 */
export function orderFor<Columns extends readonly string[]>(
  sort: SorterState<Columns>,
  columns: Record<Columns[number], AnyColumn | SQL>,
  ...tieBreakers: SQL[]
): SQL[] {
  const applied = sort.map(({ column, direction }) =>
    direction === 'desc' ? desc(columns[column]) : asc(columns[column])
  )
  return [...applied, ...tieBreakers]
}

/** The `offset` for one page. Pages start at one. */
export function offsetFor(page: number, perPage: number) {
  return Math.max(0, page - 1) * perPage
}

/** A `like` pattern that matches the search text anywhere. */
export function contains(search: string) {
  return `%${search.trim()}%`
}
