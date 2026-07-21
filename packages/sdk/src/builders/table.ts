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

export class TableBuilder implements Nodeable<TableNode> {
  #title?: string
  #data: Record<string, unknown>[] = []
  #columns: Nodeable<Field>[] = []
  #remapper: Remapper = fieldsRemappers
  #onDefect: DefectReporter = warnOnDefect

  static create() {
    return new TableBuilder()
  }

  useTitle(title: string) {
    this.#title = title
    return this
  }

  setColumns(columns: Nodeable<Field>[]) {
    this.#columns = columns
    return this
  }

  withData(data: Record<string, unknown>[]) {
    this.#data = data
    return this
  }

  /**
   * Overrides coercion for one or more field kinds. The given methods are
   * layered over the defaults, so an override handles only the kinds it names
   * and everything else keeps the standard behaviour.
   */
  useRemapper(overrides: Partial<Remapper>) {
    this.#remapper = { ...fieldsRemappers, ...overrides }
    return this
  }

  onDefect(reporter: DefectReporter) {
    this.#onDefect = reporter
    return this
  }

  [TO_NODE]() {
    const columns = this.#columns.map((column) => column[TO_NODE]())

    const data = this.#data.map((row, rowIndex) => {
      const remapped: Record<string, unknown> = {}

      for (const column of columns) {
        // A key the row never carried is a defect: a renamed column, or a shape
        // the query did not flatten. `Object.hasOwn` is what tells this apart
        // from a key that is present with an empty value.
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
        ...(this.#title !== undefined ? { title: this.#title } : {}),
        columns,
      },
      data,
    } satisfies TableNode
  }
}

export function table() {
  return TableBuilder.create()
}
