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
import { defaultRemapper, remapData } from '../fields_remapper.ts'
import { E_FOOTER_LABEL_HAS_NO_ROOM, E_UNKNOWN_FOOTER_FIELD } from '../errors.ts'
import type {
  DefectReporter,
  ExtractFieldNames,
  FieldBuilderContract,
  Nodeable,
  Remapper,
  TableFooterRow,
} from '../types.ts'

/**
 * Builds the table node: rows of records read through a set of fields.
 *
 * Each field knows its own kind, and every value is remapped to what the
 * protocol expects for that kind before it is sent. A value that cannot be
 * remapped is left out and reported rather than failing the table.
 *
 * The field names travel with the builder's type, so a footer naming a field
 * the table does not have is caught while the code is written rather than when
 * the page is opened.
 */
export class TableBuilder<FieldNames extends string = string> implements Nodeable<TableNode> {
  /** The rows to show, each keyed by field name. */
  #data: Record<string, unknown>[] = []

  /** The fields the rows are read through, in the order they render. */
  #fields: Nodeable<Field>[] = []

  /** The footer rows summarising the data rows, in the order they render. */
  #footer: TableFooterRow<FieldNames>[] = []

  /** Remaps each value to what the protocol expects for its field's kind. */
  #remapper: Remapper = defaultRemapper

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /**
   * Sets the fields, in the order they render. This replaces them, so calling
   * it twice keeps only the second list.
   *
   * The names come back out in the builder's type, which is what lets a footer
   * be checked against them.
   */
  setFields<const Fields extends readonly FieldBuilderContract<string>[]>(
    fields: Fields
  ): TableBuilder<ExtractFieldNames<Fields>> {
    this.#fields = [...fields]
    return this as unknown as TableBuilder<ExtractFieldNames<Fields>>
  }

  /**
   * Sets the footer rows summarising the data rows — a subtotal, a tax, a
   * total — each with its values under the fields they belong to.
   *
   * Only this table's field names will compile, since a name matching no
   * field has nowhere to put its value. A value may be left undefined, which
   * shows as empty; naming a field that does not exist is a typo and throws
   * when the node is built.
   *
   * How far a footer row's label reaches is never stated here. It runs up to
   * the earliest field the row names, so naming the last field alone spans the
   * label across everything before it.
   *
   * This replaces the footer, so calling it twice keeps only the second lot.
   */
  withFooter(rows: TableFooterRow<FieldNames>[]) {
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
   * Changes how values are remapped, for the field kinds named and no others.
   * The overrides are layered over the defaults, so every kind left out keeps
   * its standard remapping.
   */
  setRemapper(overrides: Partial<Remapper>) {
    this.#remapper = { ...defaultRemapper, ...overrides }
    return this
  }

  /**
   * Sets what happens to a value that could not be remapped. The default warns
   * on the console; a reporter may throw instead to fail loudly in development.
   */
  onDefect(reporter: DefectReporter) {
    this.#onDefect = reporter
    return this
  }

  /**
   * Builds the table node, remapping every value to what its field expects.
   *
   * Only the declared fields are read, so anything else on a row is ignored.
   * Two things count as a defect, and both leave the key off that row rather
   * than failing the table: a field missing from the row, and a value that
   * cannot be remapped.
   */
  [TO_NODE]() {
    const fields = this.#fields.map((field) => field[TO_NODE]())

    const data = this.#data.map((row, index) =>
      remapData(
        fields,
        row,
        (field, value, reason) => {
          this.#onDefect({ index, field: field.name, kind: field.kind, value, reason })
        },
        this.#remapper
      )
    )

    const footer = this.#footer.map((row) => {
      const named = Object.keys(row.values)

      for (const name of named) {
        const at = fields.findIndex((candidate) => candidate.name === name)

        if (at === -1) {
          throw new E_UNKNOWN_FOOTER_FIELD([row.label, name])
        }

        // The label occupies the columns drawn before the earliest field
        // named, so naming the first leaves it nowhere to sit.
        if (at === 0) {
          throw new E_FOOTER_LABEL_HAS_NO_ROOM([row.label, name])
        }
      }

      // The values are described by the same fields the rows are, so they run
      // through the same remapping and a subtotal formats like a line total.
      const only = fields.filter((field) => named.includes(field.name))

      return {
        label: row.label,
        values: remapData(
          only,
          row.values,
          (field, value, reason) => {
            this.#onDefect({ field: field.name, kind: field.kind, value, reason })
          },
          this.#remapper
        ),
      }
    })

    return {
      kind: 'table',
      fields,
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
