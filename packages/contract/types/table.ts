/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from './fields.ts'

export type TableNode = {
  kind: 'table'
  meta: {
    columns: Field[]
  }
  data: Record<string, unknown>[]
  /**
   * Lines summarising the rows above them — a subtotal, a tax, an order's
   * total, a count down a column.
   *
   * Each holds a label and values keyed by the column each one belongs under, so
   * they are described by the same columns the rows are and read the same way: a
   * currency column formats a subtotal exactly as it formats a line.
   *
   * How far the label reaches is worked out from which columns a line names —
   * up to the earliest of them — so nothing here counts columns or spans them.
   * A line naming the first column has nowhere to put its label and is refused
   * when the node is built.
   */
  footer?: {
    label: string
    values: Record<string, unknown>
  }[]
}
