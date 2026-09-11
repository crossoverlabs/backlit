/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BarListWidget, NumberField, RecordRow, TargetDefinition } from '@backlit/contract'

import { TO_NODE, VALUE_FOR } from '../../symbols.ts'
import type { LinkTarget } from '../link_target.ts'
import { warnOnDefect } from '../../defect_reporters.ts'
import type { NumberFieldBuilder } from '../fields/number.ts'
import type { RequestContext } from '../../request_context.ts'
import {
  E_BAR_LIST_VALUE_NOT_NUMBER,
  E_BAR_LIST_VALUES_OVERFULL,
  E_BAR_LIST_WITHOUT_LABEL,
  E_BAR_LIST_WITHOUT_VALUE,
} from '../../errors.ts'
import type {
  DefectReporter,
  FieldBuilderContract,
  Linkable,
  Nodeable,
  ReportDefect,
} from '../../types.ts'

/** How many value columns a bar list draws. Past this the display is a table. */
const VALUES_LIMIT = 4

/** The fields of a bar list: one label, and one number field or several. */
export type BarListFieldsInput<Row> = {
  label: FieldBuilderContract<string, unknown, Row>
  values: NumberFieldBuilder<string, Row> | readonly NumberFieldBuilder<string, Row>[]
}

/**
 * Builds the bar list widget: a ranked list of quantities, one bar per row.
 * The rows are aggregates read through fields, the series shape the chart
 * widgets share. The first value drives the fill; every value draws as a
 * column at the end of the row. The widget draws no axis, no tick, and no
 * tooltip: the label is the link when the row has one.
 *
 * The rows come first, through `widgets.barList(data)`, so the click
 * callback knows the row type ([[0127]]). The click's stable node is
 * hoisted once into `targets`, and each row carries its args ([[0129]]).
 */
export class BarListWidgetBuilder<
  Row extends Record<string, unknown> = Record<string, unknown>,
> implements Nodeable<BarListWidget> {
  /** The rows to show, each keyed by field name. */
  #data: Row[]

  /** The field that names each bar. */
  #label: FieldBuilderContract<string, unknown, never> | undefined

  /** The number fields, in the order they draw. The first drives the fill. */
  #values: NumberFieldBuilder<string, never>[] = []

  /** The heading, for a bar list inside a widget group. */
  #title: string | undefined

  /** The value a full bar stands for, when the resolver knows the whole. */
  #max: number | undefined

  /** Where a clicked bar leads, when the widget declares one. */
  #click: LinkTarget<Linkable, Row> | undefined

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** Takes the rows to show. Use `widgets.barList()` rather than constructing directly. */
  constructor(data: Row[]) {
    this.#data = data
  }

  /**
   * Sets the label and the values. `values` takes one number field or
   * several; the first drives the fill. The kinds and the limit are
   * checked when the node is built. This replaces both.
   */
  setFields(fields: BarListFieldsInput<Row>) {
    this.#label = fields.label as FieldBuilderContract<string, unknown, never>
    this.#values = [
      ...(Array.isArray(fields.values) ? fields.values : [fields.values]),
    ] as NumberFieldBuilder<string, never>[]
    return this
  }

  /** Sets the heading, for a bar list inside a widget group. */
  setTitle(title: string) {
    this.#title = title
    return this
  }

  /**
   * Sets the value a full bar stands for, so each fill is a share of a
   * whole the resolver knows. Without it the largest row is the full bar.
   */
  setMax(max: number) {
    this.#max = max
    return this
  }

  /**
   * Sets where a clicked bar leads. The link decorates the row and reads
   * its args and filters from each row at emit ([[0157]], [[0169]]).
   */
  onClick(target: LinkTarget<Linkable, Row>) {
    this.#click = target
    return this
  }

  /**
   * Sets what happens to a value that could not be remapped. The default
   * warns on the console; a reporter may throw instead to fail loudly in
   * development.
   */
  onDefect(reporter: DefectReporter) {
    this.#onDefect = reporter
    return this
  }

  /**
   * Builds the widget node. The label and at least one value are required,
   * every value must be a number field, and the values are capped, all
   * checked at build so a wrong widget fails when the page is opened in
   * development. Each row carries the label's value and each value's
   * value under the field names, built through the fields' own kinds
   * ([[0131]]).
   */
  [TO_NODE](ctx: RequestContext): BarListWidget {
    if (this.#label === undefined) {
      throw new E_BAR_LIST_WITHOUT_LABEL()
    }

    if (this.#values.length === 0) {
      throw new E_BAR_LIST_WITHOUT_VALUE()
    }

    if (this.#values.length > VALUES_LIMIT) {
      throw new E_BAR_LIST_VALUES_OVERFULL([VALUES_LIMIT])
    }

    const label = this.#label[TO_NODE](ctx)
    const values = this.#values.map((builder) => {
      const node = builder[TO_NODE](ctx)
      if (node.kind !== 'number') {
        throw new E_BAR_LIST_VALUE_NOT_NUMBER([node.name, node.kind])
      }
      return node as NumberField
    })

    const readers = [
      { builder: this.#label, node: label },
      ...this.#values.map((builder, index) => ({
        builder: builder as FieldBuilderContract<string, unknown, never>,
        node: values[index]!,
      })),
    ].filter(
      (reader, index, all) =>
        all.findIndex((other) => other.node.name === reader.node.name) === index
    )

    const registry: TargetDefinition[] = []
    const clickNode = this.#click?.[TO_NODE]()
    if (clickNode !== undefined) {
      registry.push(clickNode)
    }

    const data = this.#data.map((row, index) => {
      const remappedRow: RecordRow = {}

      for (const { builder, node } of readers) {
        const report: ReportDefect = (reason) => {
          this.#onDefect({
            index,
            field: node.name,
            kind: node.kind,
            value: row[node.name],
            reason,
          })
          return undefined
        }

        const value = builder[VALUE_FOR](row as never, node, report)
        if (value !== undefined) {
          remappedRow[node.name] = value
        }
      }

      if (this.#click !== undefined) {
        remappedRow.$click = { target: 0, ...this.#click.valueFor(row) }
      }

      return remappedRow
    })

    return {
      kind: 'bar-list',
      ...(this.#title !== undefined && { title: this.#title }),
      fields: { label, values },
      ...(this.#max !== undefined && { max: this.#max }),
      ...(registry.length > 0 && { targets: registry }),
      data,
    } satisfies BarListWidget
  }
}
