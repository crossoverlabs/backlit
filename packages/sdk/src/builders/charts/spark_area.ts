/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  NumberField,
  RecordRow,
  SparkAreaChart,
  SparkAreaChartOptions,
} from '@backlit/contract'

import { readRecordValue } from '../../utils.ts'
import { TO_NODE, VALUE_FOR } from '../../symbols.ts'
import { warnOnDefect } from '../../defect_reporters.ts'
import type { NumberFieldBuilder } from '../fields/number.ts'
import type { RequestContext } from '../../request_context.ts'
import {
  E_SPARK_AREA_CHART_SERIES_NOT_NUMBER,
  E_SPARK_AREA_CHART_WITHOUT_SERIES,
  E_SPARK_AREA_CHART_WITHOUT_X,
} from '../../errors.ts'
import type {
  DefectReporter,
  FieldBuilderContract,
  Nodeable,
  RecordLike,
  ReportDefect,
} from '../../types.ts'

/** The fields of a spark area chart: one x field, and one number field or several. */
export type SparkAreaChartFieldsInput<Row> = {
  x: FieldBuilderContract<string, unknown, Row>
  series: NumberFieldBuilder<string, Row> | readonly NumberFieldBuilder<string, Row>[]
}

/**
 * Builds the spark area chart ([[0172]], [[0190]]): a small area chart next
 * to a figure, one point per row and one area per series. The rows are
 * aggregates read through fields, the series shape the chart kinds share, in
 * the order the rows come. The chart draws no axis, no tooltip, and no
 * legend, and it has no click target.
 */
export class SparkAreaChartBuilder<
  Row extends RecordLike = RecordLike,
> implements Nodeable<SparkAreaChart> {
  /** The rows to show, each keyed by field name. */
  #data: Row[]

  /** The field that gives the position of each row. */
  #x: FieldBuilderContract<string, unknown, never> | undefined

  /** The number fields, one area each, in the order they draw. */
  #series: NumberFieldBuilder<string, never>[] = []

  /** The options the author set. */
  #options: SparkAreaChartOptions | undefined

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** Takes the rows to show. Use `charts.sparkArea()` rather than constructing directly. */
  constructor(data: Row[]) {
    this.#data = data
  }

  /**
   * Sets the x field and the series. `series` takes one number field or
   * several. The kinds are checked when the node is built. This replaces
   * both.
   */
  setFields(fields: SparkAreaChartFieldsInput<Row>) {
    this.#x = fields.x as FieldBuilderContract<string, unknown, never>
    this.#series = [
      ...(Array.isArray(fields.series) ? fields.series : [fields.series]),
    ] as NumberFieldBuilder<string, never>[]
    return this
  }

  /**
   * Sets the options: the fill of the area, how the line joins its points,
   * and the value scale. This replaces the options.
   */
  setOptions(options: SparkAreaChartOptions) {
    this.#options = options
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
  [TO_NODE](ctx: RequestContext): SparkAreaChart {
    if (this.#x === undefined) {
      throw new E_SPARK_AREA_CHART_WITHOUT_X()
    }

    if (this.#series.length === 0) {
      throw new E_SPARK_AREA_CHART_WITHOUT_SERIES()
    }

    const x = this.#x[TO_NODE](ctx)
    const series = this.#series.map((builder) => {
      const node = builder[TO_NODE](ctx)
      if (node.kind !== 'number') {
        throw new E_SPARK_AREA_CHART_SERIES_NOT_NUMBER([node.name, node.kind])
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

      return remappedRow
    })

    const options = this.#options ?? {}

    return {
      kind: 'spark-area',
      fields: { x, series },
      ...(Object.keys(options).length > 0 && { options }),
      data,
    } satisfies SparkAreaChart
  }
}
