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
import type {
  ActionTargetValue,
  HrefTargetValue,
  LinkTargetValue,
  TargetDefinition,
  TargetPresentation,
  VisitTargetValue,
} from '../targets.ts'

/**
 * One row of a table's data: the declared fields' values under their
 * field names, and nothing else — every value arrives resolved, so no
 * undeclared key travels ([[0127]]). The `$`-prefixed keys below are the
 * renderer's ([[0129]]); row data may use `$` in its own keys, only the
 * reserved names are taken.
 */
export type TableRow = Record<string, unknown> & {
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
  targets?: TargetDefinition[]

  /**
   * The table's pagination, when its scope registered a paginator
   * ([[0123]]). The address is complete on the node — the same reasoning as
   * `FiltersNode` — and the member carries what the URL cannot supply
   * ([[0141]]): the atom's identity, the page size from its configuration,
   * and the total from the resolver. The client reads the current page from
   * the URL, the way filter controls read their values.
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
   * The table's sorting, when its scope registered a sorter ([[0123]]). The
   * control writes the JSON:API form under its keyword ([[0125]]):
   * comma-separated columns, `-` for descending, position gives priority.
   * The client reads the applied sort from the URL ([[0141]]); the declared
   * columns bound what it accepts.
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
    /** The atom kind's root keyword the control writes under ([[0124]]). */
    keyword: string
    /** Whether a write through this control changes the result set ([[0126]]). */
    definesResult: boolean
    /** Whether this control's state is a position inside one result set ([[0126]]). */
    dependsOnResult: boolean
    /** The field the sort value travels under; `by` unless renamed. */
    param: string
    /** The sortable columns, matched against the table's field names. */
    columns: string[]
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
