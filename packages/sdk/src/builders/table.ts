/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, FieldRole, TableNode } from '@backlit/contract'

import { TO_NODE } from '../symbols.ts'
import { type LinkTarget } from './link_target.ts'
import { warnOnDefect } from '../defect_reporters.ts'
import { remappers } from '../field_remappers/main.ts'
import { remapLinkTarget } from '../target_remappers/main.ts'
import { E_FOOTER_LABEL_HAS_NO_ROOM, E_UNKNOWN_FOOTER_FIELD } from '../errors.ts'
import type {
  DefectReporter,
  ExtractFieldNames,
  FieldBuilderContract,
  GetFieldRoleSelectionsFor,
  Nodeable,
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
export class TableBuilder<
  Fields extends readonly FieldBuilderContract<string>[] = readonly FieldBuilderContract<string>[],
> implements Nodeable<TableNode> {
  /** The rows to show, each keyed by field name. */
  #data: Record<string, unknown>[] = []

  /** The fields the rows are read through, in the order they render. */
  #fields: Nodeable<Field>[] = []

  /** The footer rows summarising the data rows, in the order they render. */
  #footer: TableFooterRow<ExtractFieldNames<Fields>>[] = []

  /** The role selected for each field that does not use the display role. */
  #roles: Partial<Record<string, FieldRole>> = {}

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** Where a clicked row leads, when the table declares one. */
  #rowClick: LinkTarget | undefined

  /**
   * Sets the fields, in the order they render. This replaces them, so calling
   * it twice keeps only the second list.
   *
   * The names come back out in the builder's type, which is what lets a footer
   * be checked against them.
   */
  setFields<const SelectedFields extends readonly FieldBuilderContract<string>[]>(
    fields: SelectedFields
  ): TableBuilder<SelectedFields> {
    this.#fields = [...fields]
    return this as unknown as TableBuilder<SelectedFields>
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
  withFooter(rows: TableFooterRow<ExtractFieldNames<Fields>>[]) {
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
   * Selects roles for individual fields. A field left out uses the table's
   * display role. This replaces all previous selections.
   */
  setRoles(roles: GetFieldRoleSelectionsFor<Fields>) {
    this.#roles = roles
    return this
  }

  /**
   * Sets where a clicked row leads. The target's params are read off each data
   * row the way a ref's are read off its related record ([[0098]]), so a row
   * links to its own record without wrapping its identity in a self ref.
   */
  onRowClick(target: LinkTarget) {
    this.#rowClick = target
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
  [TO_NODE](): TableNode {
    const fields = this.#fields.map((field) => field[TO_NODE]())
    const rowClick = this.#rowClick?.[TO_NODE]()

    const data = this.#data.map((row, index) => {
      const remappedRow = remappers.remapDisplayRecord(
        fields,
        row,
        'display',
        this.#roles,
        (field, value, reason) => {
          this.#onDefect({ index, field: field.name, kind: field.kind, value, reason })
        }
      )

      if (rowClick === undefined) {
        return remappedRow
      }

      const linkDataProps = remapLinkTarget(rowClick, row, () => undefined)
      return linkDataProps === undefined ? remappedRow : { ...linkDataProps, ...remappedRow }
    })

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
        values: remappers.remapDisplayRecord(
          only,
          row.values,
          'display',
          this.#roles,
          (field, value, reason) => {
            this.#onDefect({ field: field.name, kind: field.kind, value, reason })
          }
        ),
      }
    })

    return {
      kind: 'table',
      fields,
      ...(Object.keys(this.#roles).length > 0 && { roles: this.#roles }),
      ...(rowClick !== undefined && { rowClick }),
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
