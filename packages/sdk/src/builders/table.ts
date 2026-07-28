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
import { coerceField, fieldsRemappers } from '../fields_remapper.ts'
import type { DefectReporter, Nodeable, Remapper } from '../types.ts'

/**
 * Builds the table node: rows of records shown under a set of columns.
 *
 * Columns are fields, so each one knows its own kind. Every value is converted
 * to what the protocol expects for that kind before it is sent, and a value that
 * cannot be converted is left out and reported rather than failing the table.
 */
export class TableBuilder implements Nodeable<TableNode> {
  /** The rows to show, each keyed by column name. */
  #data: Record<string, unknown>[] = []

  /** The fields shown as columns, in the order they render. */
  #columns: Nodeable<Field>[] = []

  /** Converts each value to what the protocol expects for its column's kind. */
  #remapper: Remapper = fieldsRemappers

  /** Where a value that could not be converted gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /**
   * Sets the columns, in the order they render. This replaces them, so calling
   * it twice keeps only the second list.
   */
  setColumns(columns: Nodeable<Field>[]) {
    this.#columns = columns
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

    const data = this.#data.map((row, rowIndex) => {
      const remapped: Record<string, unknown> = {}

      for (const column of columns) {
        if (!Object.hasOwn(row, column.key)) {
          this.#onDefect({
            rowIndex,
            key: column.key,
            kind: column.kind,
            value: undefined,
            reason: 'column is missing from the row',
          })
          continue
        }

        const raw = row[column.key]
        const value = coerceField(
          column,
          raw,
          (reason) => {
            this.#onDefect({ rowIndex, key: column.key, kind: column.kind, value: raw, reason })
            return undefined
          },
          this.#remapper
        )

        if (value !== undefined) {
          remapped[column.key] = value
        }
      }

      return remapped
    })

    return {
      kind: 'table',
      meta: {
        columns,
      },
      data,
    } satisfies TableNode
  }
}

/**
 * Defines a table.
 */
export function table() {
  return new TableBuilder()
}
