/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  LineChart,
  LineChartOptions,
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
  E_LINE_CHART_SERIES_NOT_NUMBER,
  E_LINE_CHART_WITHOUT_SERIES,
  E_LINE_CHART_WITHOUT_X,
} from '../../errors.ts'
import type {
  DefectReporter,
  FieldBuilderContract,
  Linkable,
  Nodeable,
  RecordLike,
  ReportDefect,
} from '../../types.ts'

/** The fields of a line chart: one axis field, and one number field or several. */
export type LineChartFieldsInput<Row> = {
  x: FieldBuilderContract<string, unknown, Row>
  series: NumberFieldBuilder<string, Row> | readonly NumberFieldBuilder<string, Row>[]
}

/**
 * Builds the line chart ([[0176]]): a value over an axis, one point per row
 * and one line per series. The rows are aggregates read through fields, the
 * series shape the chart kinds share, in the order they come. The options
 * follow Tremor's `LineChart` ([[0175]]), and the node carries only the
 * options set.
 *
 * The rows come first, through `charts.line(data)`, so the click callback
 * knows the row type ([[0127]]). The click's stable node is hoisted once
 * into `targets`, and each row carries its args ([[0129]]).
 */
export class LineChartBuilder<Row extends RecordLike = RecordLike> implements Nodeable<LineChart> {
  /** The rows to show, each keyed by field name. */
  #data: Row[]

  /** The field that places each row on the axis. */
  #x: FieldBuilderContract<string, unknown, never> | undefined

  /** The number fields, one line each, in the order they draw. */
  #series: NumberFieldBuilder<string, never>[] = []

  /** The options the author set. */
  #options: LineChartOptions | undefined

  /** Where a clicked point leads, when the chart declares one. */
  #click: LinkTarget<Linkable, Row> | undefined

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** Takes the rows to show. Use `charts.line()` rather than constructing directly. */
  constructor(data: Row[]) {
    this.#data = data
  }

  /**
   * Sets the x field and the series. `series` takes one number field or
   * several. The kinds are checked when the node is built. This replaces
   * both.
   */
  setFields(fields: LineChartFieldsInput<Row>) {
    this.#x = fields.x as FieldBuilderContract<string, unknown, never>
    this.#series = [
      ...(Array.isArray(fields.series) ? fields.series : [fields.series]),
    ] as NumberFieldBuilder<string, never>[]
    return this
  }

  /**
   * Sets the options: which parts of the chart draw, how the line joins its
   * points, the ticks of the x axis, and the scale of the y axis. This
   * replaces the options.
   */
  setOptions(options: LineChartOptions) {
    this.#options = options
    return this
  }

  /**
   * Sets where a clicked point leads. The link decorates the row and reads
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
   * Builds the chart node. The x field and at least one series are
   * required, and every series must be a number field, all checked at
   * build so a wrong chart fails when the page is opened in development.
   * Each row carries the x value and each series value under the field
   * names, built through the fields' own kinds ([[0131]]). Empty options
   * are left off, so the renderer's defaults apply.
   */
  [TO_NODE](ctx: RequestContext): LineChart {
    if (this.#x === undefined) {
      throw new E_LINE_CHART_WITHOUT_X()
    }

    if (this.#series.length === 0) {
      throw new E_LINE_CHART_WITHOUT_SERIES()
    }

    const x = this.#x[TO_NODE](ctx)
    const series = this.#series.map((builder) => {
      const node = builder[TO_NODE](ctx)
      if (node.kind !== 'number') {
        throw new E_LINE_CHART_SERIES_NOT_NUMBER([node.name, node.kind])
      }
      return node as NumberField
    })

    const readers = [
      { builder: this.#x, node: x },
      ...this.#series.map((builder, index) => ({
        builder: builder as FieldBuilderContract<string, unknown, never>,
        node: series[index]!,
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
            value: readRecordValue(row, node.name),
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

    const options = this.#options ?? {}

    return {
      kind: 'line',
      fields: { x, series },
      ...(Object.keys(options).length > 0 && { options }),
      ...(registry.length > 0 && { targets: registry }),
      data,
    } satisfies LineChart
  }
}
