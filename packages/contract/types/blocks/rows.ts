/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ActionTargetValue,
  HrefTargetValue,
  LinkTargetValue,
  TargetPresentation,
  VisitTargetValue,
} from '../targets.ts'

/**
 * One record as a block that shows many records sends it: the declared
 * fields' values under their field names, and nothing else — every value
 * arrives resolved, so no undeclared key travels ([[0127]]). The
 * `$`-prefixed keys below are the renderer's ([[0129]]); row data may use
 * `$` in its own keys, only the reserved names are taken.
 *
 * The table and the list send the same row ([[0159]]). A consumer that reads
 * a row's targets does not need to know which block sent it.
 */
export type RecordRow = Record<string, unknown> & {
  /** Where the row leads when it is clicked. A row without one draws as a plain row. */
  $click?: { target: number } & LinkTargetValue
  /** The row's targets in render order. A skipped target is absent, not null. */
  $actions?: (
    | (TargetPresentation & { target?: never; disabled: true })
    | ({ target: number } & (
        VisitTargetValue | HrefTargetValue | (ActionTargetValue & { disabled?: false })
      ))
  )[]
}

/**
 * A block's pagination, when its scope registered a paginator ([[0123]]).
 * The address is complete on the node — the same reasoning as `FiltersNode`
 * — and the member carries what the URL cannot supply ([[0141]]): the atom's
 * identity, the page size from its configuration, and the total from the
 * resolver. The client reads the current page from the URL, the way filter
 * controls read their values.
 */
export type PaginationMember = {
  /** The resource the view belongs to, the first part of the address. */
  resource: string
  /** The name of the view the block was resolved under. */
  view: string
  /** The args the view was addressed with, in declared order ([[0094]]). */
  args?: string[]
  /** The zone whose scope the control writes to. Absent for the view scope. */
  zone?: string
  /** The atom kind's root keyword the control writes under ([[0124]]). */
  keyword: string
  /** Whether a write through this control changes the result set ([[0126]]). */
  definesResult: boolean
  /** Whether this control's state is a position inside one result set ([[0126]]). */
  dependsOnResult: boolean
  /** The field the page number travels under; `page` unless renamed. */
  param: string
  /** How many rows one page shows. */
  perPage: number
  /** How many rows exist in all, when the resolver reported it. */
  total?: number
}

/**
 * A block's sorting, when its scope registered a sorter ([[0123]]). The
 * control writes the JSON:API form under its keyword ([[0125]]):
 * comma-separated columns, `-` for descending, position gives priority.
 * The client reads the applied sort from the URL ([[0141]]); the declared
 * columns bound what it accepts.
 */
export type SortingMember = {
  /** The resource the view belongs to, the first part of the address. */
  resource: string
  /** The name of the view the block was resolved under. */
  view: string
  /** The args the view was addressed with, in declared order ([[0094]]). */
  args?: string[]
  /** The zone whose scope the control writes to. Absent for the view scope. */
  zone?: string
  /** The atom kind's root keyword the control writes under ([[0124]]). */
  keyword: string
  /** Whether a write through this control changes the result set ([[0126]]). */
  definesResult: boolean
  /** Whether this control's state is a position inside one result set ([[0126]]). */
  dependsOnResult: boolean
  /** The field the sort value travels under; `by` unless renamed. */
  param: string
  /** The sortable columns, matched against the block's field names. */
  columns: string[]
}
