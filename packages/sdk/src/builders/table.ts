/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ActionTargetValue,
  Field,
  FieldRole,
  TableNode,
  TableRow,
  TargetDefinition,
} from '@backlit/contract'

import { TO_NODE, VALUE_FOR } from '../symbols.ts'
import type { Sorter } from '../sorter.ts'
import { toStateAddress } from '../utils.ts'
import type { Paginator } from '../paginator.ts'
import { type LinkTarget } from './link_target.ts'
import { warnOnDefect } from '../defect_reporters.ts'
import type { RequestContext } from '../request_context.ts'
import {
  E_FOOTER_LABEL_HAS_NO_ROOM,
  E_MIXED_STATE_SCOPES,
  E_UNKNOWN_FOOTER_FIELD,
} from '../errors.ts'
import type {
  DefectReporter,
  ExtractFieldNames,
  FieldBuilderContract,
  GetFieldRoleSelectionsFor,
  Linkable,
  Nodeable,
  ReportDefect,
  StateBinding,
  TableFooterRow,
  TargetBuilderContract,
} from '../types.ts'

/**
 * Builds the table node: rows of records read through a set of fields.
 *
 * Each field knows its own kind, and every value is remapped to what the
 * protocol expects for that kind before it is sent. A value that cannot be
 * remapped is left out and reported rather than failing the table.
 *
 * The rows come first, through `table(data)`, so every callback the table
 * accepts knows the row type ([[0127]]). The field names travel with the
 * builder's type, so a footer naming a field the table does not have is
 * caught while the code is written rather than when the page is opened.
 *
 * A row click attaches navigation to the row. Row actions define their own
 * controls. Their stable nodes share the `targets` registry, and each
 * per-record half stays on its row ([[0155]], [[0157]]).
 */
export class TableBuilder<
  Row extends Record<string, unknown> = Record<string, unknown>,
  Fields extends readonly FieldBuilderContract<string, unknown, never>[] =
    readonly FieldBuilderContract<string, unknown, never>[],
> implements Nodeable<TableNode> {
  /** The rows to show, each keyed by field name. */
  #data: Row[]

  /** The fields the rows are read through, in the order they render. */
  #fields: FieldBuilderContract<string, unknown, never>[] = []

  /** The footer rows summarising the data rows, in the order they render. */
  #footer: TableFooterRow<ExtractFieldNames<Fields>>[] = []

  /** The role selected for each field that does not use the display role. */
  #roles: Partial<Record<string, FieldRole>> = {}

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** Where a clicked row leads, when the table declares one. */
  #rowClick: LinkTarget<Linkable, Row> | undefined

  /** The row's targets, in the order they render, when the table declares any. */
  #rowActions: TargetBuilderContract<Row>[] = []

  /** The paginator binding this table pages through, when one was placed. */
  #paginator: StateBinding<Paginator> | undefined

  /** The row count the resolver reported, when it reported one. */
  #total: number | undefined

  /** The sorter binding this table sorts through, when one was placed. */
  #sorter: StateBinding<Sorter> | undefined

  /** Takes the rows to show. Use `table()` rather than constructing directly. */
  constructor(data: Row[]) {
    this.#data = data
  }

  /**
   * Sets the fields, in the order they render. This replaces them, so calling
   * it twice keeps only the second list.
   *
   * The names come back out in the builder's type, which is what lets a footer
   * be checked against them.
   */
  setFields<const SelectedFields extends readonly FieldBuilderContract<string, unknown, never>[]>(
    // The intersection is the check: each field's row must be satisfied
    // by this table's rows, which is where a field configured for other
    // rows is refused and an unannotated callback learns the row type.
    fields: SelectedFields & readonly FieldBuilderContract<string, unknown, Row>[]
  ): TableBuilder<Row, SelectedFields> {
    this.#fields = [...fields]
    return this as unknown as TableBuilder<Row, SelectedFields>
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
   * Selects roles for individual fields. A field left out uses the table's
   * display role. This replaces all previous selections.
   */
  setRoles(roles: GetFieldRoleSelectionsFor<Fields>) {
    this.#roles = roles
    return this
  }

  /**
   * Sets where a clicked row leads. The link decorates the row and reads
   * its args from each row at emit ([[0157]]).
   */
  onRowClick(target: LinkTarget<Linkable, Row>) {
    this.#rowClick = target
    return this
  }

  /**
   * Sets the row's standalone controls in the order they render. Each is
   * declared once; its row members are read from each row at emit
   * ([[0155]]). This replaces the controls, so calling it twice keeps only
   * the second list.
   */
  setRowActions(targets: TargetBuilderContract<Row>[]) {
    this.#rowActions = [...targets]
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
   * `table(data).setPaginator(zone.state.paginator, { total })`. The table
   * stores the binding and nothing else; the node member is built at
   * resolve, when the context supplies the address. The current page is URL
   * state the client reads itself ([[0141]]). The total comes from the
   * resolver's own query, so it rides in here; without it the control pages
   * blind — previous and next, no count.
   */
  setPaginator(binding: StateBinding<Paginator>, options: { total?: number } = {}) {
    this.#paginator = binding
    this.#total = options.total
    return this
  }

  /**
   * Places sorting on this table, from the binding its scope minted —
   * `table(data).setSorter(zone.state.sorter)`. The columns come from the
   * atom's declaration; the applied sort is URL state the client reads
   * itself ([[0141]]), so nothing else rides in.
   */
  setSorter(binding: StateBinding<Sorter>) {
    this.#sorter = binding
    return this
  }

  /**
   * Builds the table node, remapping every value to what its field expects.
   *
   * Only the declared fields are read, so anything else on a row is ignored
   * and nothing undeclared travels ([[0127]]). Two things count as a defect,
   * and both leave the key off that row rather than failing the table: a
   * field missing from the row, and a value that cannot be remapped.
   *
   * The targets registry is built here ([[0129]]): each declared target's
   * node is hoisted once, one member per distinct identity, and every row
   * carries the per-record halves that resolved for it — `$click` for the
   * row click, `$actions` in declared order with declined targets absent.
   *
   * The state members carry the address and the atom's identity — the same
   * block the filters node carries — plus what the URL cannot supply
   * ([[0141]]): the page size and the total, the sortable columns. A table
   * that placed no binding builds the bare node. A sorter and a paginator
   * with different scopes are refused ([[0126]]): a sort write resets only
   * its own boundary's page, and the other scope's page would stay stale
   * over a reordered result.
   */
  [TO_NODE](ctx: RequestContext): TableNode {
    if (
      this.#paginator !== undefined &&
      this.#sorter !== undefined &&
      this.#paginator.zone !== this.#sorter.zone
    ) {
      throw new E_MIXED_STATE_SCOPES([
        this.#sorter.zone ?? 'the view',
        this.#paginator.zone ?? 'the view',
      ])
    }

    const pairs = this.#fields.map((builder) => ({ builder, node: builder[TO_NODE](ctx) }))
    const fields = pairs.map(({ node }) => node)

    const registry: TargetDefinition[] = []
    const indexes = new Map<string, number>()
    const register = (node: TargetDefinition) => {
      const key = JSON.stringify(node)

      let index = indexes.get(key)
      if (index === undefined) {
        index = registry.push(node) - 1
        indexes.set(key, index)
      }

      return index
    }
    const clickNode = this.#rowClick?.[TO_NODE]()
    const click =
      clickNode === undefined ? undefined : { node: clickNode, index: register(clickNode) }
    const actions = this.#rowActions.map((target) => {
      let targetNode: TargetDefinition | undefined
      return { target, node: () => (targetNode ??= target[TO_NODE](ctx)) }
    })

    const data = this.#data.map((row, index) => {
      const remappedRow: TableRow = this.#valuesFor(row, pairs, index)

      const onDefect: DefectReporter = (defect) => {
        this.#onDefect({ ...defect, index })
      }
      const report: ReportDefect = (reason) => {
        onDefect({ reason })
        return undefined
      }

      if (click !== undefined) {
        const value = this.#rowClick!.valueFor(row)
        remappedRow.$click = { target: click.index, ...value }
      }

      const values = actions
        .map(({ target, node }): NonNullable<TableRow['$actions']>[number] | undefined => {
          const value = target[VALUE_FOR](row, report, {
            ctx,
            onDefect,
            requireLabel: true,
            repeated: true,
          })
          if (value === undefined) {
            return undefined
          }

          if ('disabled' in value && value.disabled === true) {
            return value as ActionTargetValue & { disabled: true }
          }

          const at = register(node())
          return { target: at, ...value }
        })
        .filter((value): value is NonNullable<TableRow['$actions']>[number] => value !== undefined)
      if (values.length > 0) {
        remappedRow.$actions = values
      }

      return remappedRow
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

      // The values are described by the same fields the rows are, so a
      // footer row is a record like any other and a subtotal formats like
      // a line total. The footer row's own values object is the record.
      const only = pairs.filter(({ node }) => named.includes(node.name))

      return {
        label: row.label,
        values: this.#valuesFor(row.values, only),
      }
    })

    const pagination = this.#paginator && {
      pagination: {
        ...toStateAddress(this.#paginator, ctx),
        param: this.#paginator.atom.param(),
        perPage: this.#paginator.atom.perPage(),
        ...(this.#total !== undefined && { total: this.#total }),
      },
    }

    const sorting = this.#sorter && {
      sorting: {
        ...toStateAddress(this.#sorter, ctx),
        param: this.#sorter.atom.param(),
        columns: [...this.#sorter.atom.columns()],
      },
    }

    return {
      kind: 'table',
      fields,
      ...(Object.keys(this.#roles).length > 0 && { roles: this.#roles }),
      ...(registry.length > 0 && { targets: registry }),
      data,
      ...(footer.length > 0 && { footer }),
      ...pagination,
      ...sorting,
    } satisfies TableNode
  }

  /**
   * Builds one record's values through the fields: each field produces
   * its own value through `VALUE_FOR` ([[0131]]). A value that could not
   * be built is left off and reported.
   */
  #valuesFor(
    record: Record<string, unknown>,
    fields: { builder: FieldBuilderContract<string, unknown, never>; node: Field }[],
    index?: number
  ): TableRow {
    const values: TableRow = {}

    for (const { builder, node } of fields) {
      const report: ReportDefect = (reason) => {
        this.#onDefect({
          ...(index !== undefined && { index }),
          field: node.name,
          kind: node.kind,
          value: record[node.name],
          reason,
        })
        return undefined
      }

      const role = this.#roles[node.name]
      const value = builder[VALUE_FOR](
        record as never,
        node,
        report,
        (role === undefined ? undefined : { role }) as never
      )

      if (value !== undefined) {
        values[node.name] = value
      }
    }

    return values
  }
}

/**
 * Defines a table from the rows it shows. The rows come first so their
 * type reaches every callback the table accepts ([[0127]]).
 */
export function table<Row extends Record<string, unknown>>(data: Row[]): TableBuilder<Row> {
  return new TableBuilder(data)
}
