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
import type { Sorter } from '../sorter.ts'
import type { Paginator } from '../paginator.ts'
import { type LinkTarget } from './link_target.ts'
import { warnOnDefect } from '../defect_reporters.ts'
import { remappers } from '../field_remappers/main.ts'
import type { RequestContext } from '../request_context.ts'
import { remapLinkTarget } from '../target_remappers/main.ts'
import { E_FOOTER_LABEL_HAS_NO_ROOM, E_UNKNOWN_FOOTER_FIELD } from '../errors.ts'
import type {
  DefectReporter,
  ExtractFieldNames,
  FieldBuilderContract,
  GetFieldRoleSelectionsFor,
  Nodeable,
  StateBinding,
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

  /** The paginator binding this table pages through, when one was placed. */
  #paginator: StateBinding<Paginator> | undefined

  /** The row count the resolver reported, when it reported one. */
  #total: number | undefined

  /** The sorter binding this table sorts through, when one was placed. */
  #sorter: StateBinding<Sorter> | undefined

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
   * Places pagination on this table, from the binding its scope minted —
   * `table().setPaginator(zone.state.paginator, { total })`. The table
   * stores the binding and nothing else; the node member is built at
   * resolve, when the context supplies the address and the resolved page.
   * The total comes from the resolver's own query, so it rides in here;
   * without it the control pages blind — previous and next, no count.
   */
  setPaginator(binding: StateBinding<Paginator>, options: { total?: number } = {}) {
    this.#paginator = binding
    this.#total = options.total
    return this
  }

  /**
   * Places sorting on this table, from the binding its scope minted —
   * `table().setSorter(zone.state.sorter)`. The columns come from the
   * atom's declaration and the applied sorts from the URL at resolve, so
   * nothing else rides in.
   */
  setSorter(binding: StateBinding<Sorter>) {
    this.#sorter = binding
    return this
  }

  /**
   * Builds the table node, remapping every value to what its field expects.
   *
   * Only the declared fields are read, so anything else on a row is ignored.
   * Two things count as a defect, and both leave the key off that row rather
   * than failing the table: a field missing from the row, and a value that
   * cannot be remapped.
   *
   * The state members are what the context is for ([[0123]]): each carries
   * the address — the same reasoning as the filters node — and the resolved
   * values, parsed here so the parse rules stay server-only. A table that
   * placed no binding builds the bare node.
   */
  [TO_NODE](ctx: RequestContext): TableNode {
    const fields = this.#fields.map((field) => field[TO_NODE](ctx))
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

    const pagination = this.#paginator && {
      pagination: {
        ...this.#address(ctx, this.#paginator),
        param: this.#paginator.atom.fieldNames()[0]!,
        ...ctx.parse({ state: { values: this.#paginator } }).values,
        ...(this.#total !== undefined && { total: this.#total }),
      },
    }

    const sorting = this.#sorter && {
      sorting: {
        ...this.#address(ctx, this.#sorter),
        param: this.#sorter.atom.fieldNames()[0]!,
        columns: [...this.#sorter.atom.columns()],
        applied: ctx.parse({ state: { values: this.#sorter } }).values,
      },
    }

    return {
      kind: 'table',
      fields,
      ...(Object.keys(this.#roles).length > 0 && { roles: this.#roles }),
      ...(rowClick !== undefined && { rowClick }),
      data,
      ...(footer.length > 0 && { footer }),
      ...pagination,
      ...sorting,
    } satisfies TableNode
  }

  /**
   * The address a state member carries: what the request supplies, and the
   * binding's zone when it has one — the same pair the filters node writes.
   */
  #address(ctx: RequestContext, binding: StateBinding<Paginator | Sorter>) {
    return {
      resource: ctx.resource,
      view: ctx.name,
      ...(ctx.args.length > 0 && { args: ctx.args }),
      ...(binding.zone !== undefined && { zone: binding.zone }),
    }
  }
}

/**
 * Defines a table.
 */
export function table() {
  return new TableBuilder()
}
