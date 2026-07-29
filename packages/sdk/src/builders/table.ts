/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, TableNode } from '@backlit/contract'

import { TO_NODE } from '../symbols.ts'
import { warnOnDefect } from '../utils.ts'
import { fieldsRemappers, remapData } from '../fields_remapper.ts'
import { E_FOOTER_LABEL_HAS_NO_ROOM, E_UNKNOWN_FOOTER_COLUMN } from '../errors.ts'
import type {
  DefectReporter,
  ExtractFieldNames,
  FieldBuilder,
  Nodeable,
  Remapper,
  TableFooterRow,
} from '../types.ts'

/**
 * Builds the table node: rows of records shown under a set of columns.
 *
 * Columns are fields, so each one knows its own kind. Every value is converted
 * to what the protocol expects for that kind before it is sent, and a value that
 * cannot be converted is left out and reported rather than failing the table.
 *
 * The column names travel with the builder's type, so a footer naming a column
 * the table does not have is caught while the code is written rather than when
 * the page is opened.
 */
export class TableBuilder<Columns extends string = string> implements Nodeable<TableNode> {
  /** The rows to show, each keyed by column name. */
  #data: Record<string, unknown>[] = []

  /** The fields shown as columns, in the order they render. */
  #columns: Nodeable<Field>[] = []

  /** The lines summarising the rows, in the order they render. */
  #footer: TableFooterRow<Columns>[] = []

  /** Converts each value to what the protocol expects for its column's kind. */
  #remapper: Remapper = fieldsRemappers

  /** Where a value that could not be converted gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /**
   * Sets the columns, in the order they render. This replaces them, so calling
   * it twice keeps only the second list.
   *
   * The names come back out in the builder's type, which is what lets a footer
   * be checked against them.
   */
  setColumns<const Fields extends readonly FieldBuilder<string>[]>(
    columns: Fields
  ): TableBuilder<ExtractFieldNames<Fields>> {
    this.#columns = [...columns]
    return this as unknown as TableBuilder<ExtractFieldNames<Fields>>
  }

  /**
   * Sets the lines summarising the rows — a subtotal, a tax, a total — each
   * with its values under the columns they belong to.
   *
   * Only this table's column names will compile, since a name matching no
   * column has nowhere to put its value. A value may be left undefined, which
   * shows as empty; naming a column that does not exist is a typo and throws
   * when the node is built.
   *
   * How far a line's label reaches is never stated here. It runs up to the
   * earliest column the line names, so naming the last column alone spans the
   * label across everything before it.
   *
   * This replaces the lines, so calling it twice keeps only the second lot.
   */
  withFooter(rows: TableFooterRow<Columns>[]) {
    this.#footer = rows
    return this
  }

  /**
   * Sets the rows to show. This replaces them, so calling it twice keeps only
   * the second list.
   */
  withData(data: Record<string, unknown>[]) {
    this.#data = data
    return this
  }

  /**
   * Changes how values are converted, for the field kinds named and no others.
   * The overrides are layered over the defaults, so every kind left out keeps
   * its standard conversion.
   */
  useRemapper(overrides: Partial<Remapper>) {
    this.#remapper = { ...fieldsRemappers, ...overrides }
    return this
  }

  /**
   * Sets what happens to a value that could not be converted. The default warns
   * on the console; a reporter may throw instead to fail loudly in development.
   */
  onDefect(reporter: DefectReporter) {
    this.#onDefect = reporter
    return this
  }

  /**
   * Builds the table node, converting every value to what its column expects.
   *
   * Only the declared columns are read, so anything else on a row is ignored.
   * Two things count as a defect, and both leave the key off that row rather
   * than failing the table: a column missing from the row, and a value that
   * cannot be converted.
   */
  [TO_NODE]() {
    const columns = this.#columns.map((column) => column[TO_NODE]())

    const data = this.#data.map((row, rowIndex) =>
      remapData(
        columns,
        row,
        (field, value, reason) => {
          this.#onDefect({ rowIndex, key: field.key, kind: field.kind, value, reason })
        },
        this.#remapper
      )
    )

    const footer = this.#footer.map((row) => {
      const named = Object.keys(row.values)

      for (const column of named) {
        const at = columns.findIndex((candidate) => candidate.key === column)

        if (at === -1) {
          throw new E_UNKNOWN_FOOTER_COLUMN([row.label, column])
        }

        // The label occupies the columns before the earliest one named, so
        // naming the first leaves it nowhere to sit.
        if (at === 0) {
          throw new E_FOOTER_LABEL_HAS_NO_ROOM([row.label, column])
        }
      }

      // The values are described by the same columns the rows are, so they run
      // through the same conversion and a subtotal formats like a line total.
      const only = columns.filter((column) => named.includes(column.key))

      return {
        label: row.label,
        values: remapData(
          only,
          row.values,
          (field, value, reason) => {
            this.#onDefect({ rowIndex: 0, key: field.key, kind: field.kind, value, reason })
          },
          this.#remapper
        ),
      }
    })

    return {
      kind: 'table',
      meta: {
        columns,
      },
      data,
      ...(footer.length > 0 && { footer }),
    } satisfies TableNode
  }
}

/**
 * Defines a table.
 */
export function table() {
  return new TableBuilder()
}
