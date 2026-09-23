/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  BarListChart,
  BarListOptions,
  ChartColor,
  NumberField,
  RecordRow,
  TargetDefinition,
} from '@backlit/contract'

import { readRecordValue } from '../../utils.ts'
import { TO_NODE, VALUE_FOR } from '../../symbols.ts'
import type { LinkTarget } from '../link_target.ts'
import { warnOnDefect } from '../../defect_reporters.ts'
import type { NumberFieldBuilder } from '../fields/number.ts'
import type { RequestContext } from '../../request_context.ts'
import {
  E_BAR_LIST_VALUE_NOT_NUMBER,
  E_BAR_LIST_WITHOUT_LABEL,
  E_BAR_LIST_WITHOUT_VALUE,
} from '../../errors.ts'
import type {
  DefectReporter,
  FieldBuilderContract,
  Linkable,
  Nodeable,
  RecordLike,
  ReportDefect,
} from '../../types.ts'

/** The fields of a bar list: one label and one number field. */
export type BarListFieldsInput<Row> = {
  label: FieldBuilderContract<string, unknown, Row>
  value: NumberFieldBuilder<string, Row>
}

/**
 * Builds the bar list chart ([[0164]], [[0190]]): a ranked list of
 * quantities, one bar per row. The rows are aggregates read through fields,
 * the series shape the chart kinds share. The value gives the width of the
 * bar and draws at the end of the row. The chart draws no axis, no tick, and
 * no tooltip. The widget around it names it.
 *
 * The rows come first, through `charts.barList(data)`, so the click
 * callback knows the row type ([[0127]]). The click's stable node is
 * hoisted once into `targets`, and each row carries its args ([[0129]]).
 */
export class BarListChartBuilder<
  Row extends RecordLike = RecordLike,
> implements Nodeable<BarListChart> {
  /** The rows to show, each keyed by field name. */
  #data: Row[]

  /** The field that names each bar. */
  #label: FieldBuilderContract<string, unknown, never> | undefined

  /** The number field that gives the width of each bar. */
  #value: NumberFieldBuilder<string, never> | undefined

  /** The options the author set. */
  #options: BarListOptions | undefined

  /** Where a clicked bar leads, when the chart declares one. */
  #click: LinkTarget<Linkable, Row> | undefined

  /** The colour of the bars: one token number for all, or one that a callback reads from each row. */
  #color: ChartColor | ((row: Row) => ChartColor | undefined) | undefined

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** Takes the rows to show. Use `charts.barList()` rather than constructing directly. */
  constructor(data: Row[]) {
    this.#data = data
  }

  /**
   * Sets the label and the value. The kind of the value is checked when the
   * node is built. This replaces both.
   */
  setFields(fields: BarListFieldsInput<Row>) {
    this.#label = fields.label as FieldBuilderContract<string, unknown, never>
    this.#value = fields.value as NumberFieldBuilder<string, never>
    return this
  }

  /**
   * Sets the options: the order of the bars. Without `sortOrder` the bars
   * draw in descending order of their value, and `none` keeps the order of
   * the rows. This replaces the options.
   */
  setOptions(options: BarListOptions) {
    this.#options = options
    return this
  }

  /**
   * Sets the colour of the bars. A colour is the number of a series colour
   * token of the theme, from 1 to 10, and not a colour value. Give one number
   * for all the bars, or a callback that gives the number of each row. A row
   * for which the callback gives nothing draws in the first colour.
   */
  setColor(color: ChartColor | ((row: Row) => ChartColor | undefined)) {
    this.#color = color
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
   * Builds the chart node. The label and the value are required, and the
   * value must be a number field, all checked at build so a wrong chart
   * fails when the page is opened in development. Each row carries the
   * label's value and the value under the field names, built through the
   * fields' own kinds ([[0131]]). Empty options are left off, so the
   * renderer's defaults apply.
   */
  [TO_NODE](ctx: RequestContext): BarListChart {
    if (this.#label === undefined) {
      throw new E_BAR_LIST_WITHOUT_LABEL()
    }

    if (this.#value === undefined) {
      throw new E_BAR_LIST_WITHOUT_VALUE()
    }

    const label = this.#label[TO_NODE](ctx)
    const value = this.#value[TO_NODE](ctx)
    if (value.kind !== 'number') {
      throw new E_BAR_LIST_VALUE_NOT_NUMBER([value.name, value.kind])
    }

    const readers = [
      { builder: this.#label, node: label },
      {
        builder: this.#value as FieldBuilderContract<string, unknown, never>,
        node: value as NumberField,
      },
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
            value: readRecordValue(row, node.name),
            reason,
          })
          return undefined
        }

        const remapped = builder[VALUE_FOR](row as never, node, report)
        if (remapped !== undefined) {
          remappedRow[node.name] = remapped
        }
      }

      if (this.#click !== undefined) {
        remappedRow.$click = { target: 0, ...this.#click.valueFor(row) }
      }

      const color = typeof this.#color === 'function' ? this.#color(row) : this.#color
      if (color !== undefined) {
        remappedRow.$color = color
      }

      return remappedRow
    })

    const options = this.#options ?? {}

    return {
      kind: 'bar-list',
      fields: { label, value: value as NumberField },
      ...(Object.keys(options).length > 0 && { options }),
      ...(registry.length > 0 && { targets: registry }),
      data,
    } satisfies BarListChart
  }
}
