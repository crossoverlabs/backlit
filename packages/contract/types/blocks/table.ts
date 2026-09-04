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
import type { TargetDefinition } from '../targets.ts'
import type { PaginationMember, RecordRow, SortingMember } from './rows.ts'

/** One row of a table's data. The same row a list sends ([[0159]]). */
export type TableRow = RecordRow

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

  pagination?: PaginationMember
  sorting?: SortingMember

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
