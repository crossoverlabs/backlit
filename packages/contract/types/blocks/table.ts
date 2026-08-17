/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from '../fields/main.ts'
import type { FieldRole } from '../fields/roles.ts'
import type { Target, TargetValue } from '../targets.ts'

/**
 * One row of a table's data: the declared fields' values under their
 * field names, and nothing else — every value arrives resolved, so no
 * undeclared key travels ([[0127]]). The `$`-prefixed keys below are the
 * renderer's ([[0129]]); row data may use `$` in its own keys, only the
 * reserved names are taken.
 */
export type TableRow = Record<string, unknown> & {
  /** Where the row leads when it is clicked. A row without one draws as a plain row. */
  $click?: { target: number } & TargetValue
  /** The row's targets in render order. A skipped target is absent, not null. */
  $actions?: ({ target: number } & TargetValue)[]
}

export type TableNode = {
  kind: 'table'
  /**
   * The fields the rows are read through ([[0095]]). A column is what the
   * renderer draws for one of them — rendering vocabulary, not a wire key.
   */
  fields: Field[]

  /** Role selections keyed by field name. Fields left out use the display role. */
  roles?: Partial<Record<string, FieldRole>>

  /**
   * The distinct target nodes that occurred anywhere in this table's
   * data, in first-occurrence order ([[0129]]). Target values on the
   * rows reference a member by index and merge into it at render. Absent
   * when no row produced a target.
   */
  targets?: Target[]

  /**
   * The table's pagination, when its scope registered a paginator
   * ([[0123]]). The address is complete on the node — the same reasoning as
   * `FiltersNode` — and the control writes under the `p` keyword
   * ([[0124]]).
   *
   * `page` and `perPage` are the resolved values this content was built
   * from, so the parse rules stay server-only ([[0021]]). They cannot go
   * stale: a write to the scope's values refetches the zone, and fresh
   * resolved values arrive with the fresh node.
   */
  pagination?: {
    /** The resource the view belongs to, the first part of the address. */
    resource: string
    /** The name of the view the table was resolved under. */
    view: string
    /** The args the view was addressed with, in declared order ([[0094]]). */
    args?: string[]
    /** The zone whose scope the control writes to. Absent for the view scope. */
    zone?: string
    /** The field the page number travels under; `page` unless renamed. */
    param: string
    /** The resolved page this content was built from, one or more. */
    page: number
    /** How many rows one page shows. */
    perPage: number
    /** How many rows exist in all, when the resolver reported it. */
    total?: number
  }

  /**
   * The table's sorting, when its scope registered a sorter ([[0123]]). The
   * control writes the JSON:API form under the `s` keyword ([[0125]]):
   * comma-separated columns, `-` for descending, position gives priority.
   */
  sorting?: {
    /** The resource the view belongs to, the first part of the address. */
    resource: string
    /** The name of the view the table was resolved under. */
    view: string
    /** The args the view was addressed with, in declared order ([[0094]]). */
    args?: string[]
    /** The zone whose scope the control writes to. Absent for the view scope. */
    zone?: string
    /** The field the sort value travels under; `by` unless renamed. */
    param: string
    /** The sortable columns, matched against the table's field names. */
    columns: string[]
    /** The resolved sorts this content was built from, in priority order. */
    applied: { column: string; direction: 'asc' | 'desc' }[]
  }

  data: TableRow[]
  /**
   * Footer rows summarising the data rows above them — a subtotal, a tax, an
   * order's total, a count down a field.
   *
   * Each holds a label and values keyed by the field each one belongs under, so
   * they are described by the same fields the rows are and read the same way: a
   * currency field formats a subtotal exactly as it formats a line item.
   *
   * How far the label reaches is worked out from which fields a footer row
   * names — up to the earliest of them — so nothing here counts columns or
   * spans them. A footer row naming the first field has nowhere to put its
   * label and is refused when the node is built.
   */
  footer?: {
    label: string
    values: Record<string, unknown>
  }[]
}
