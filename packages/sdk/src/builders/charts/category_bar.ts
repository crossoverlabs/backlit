/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  CategoryBarChart,
  CategoryBarOptions,
  NumberField,
  RecordRow,
} from '@backlit/contract'

import { readRecordValue } from '../../utils.ts'
import { TO_NODE, VALUE_FOR } from '../../symbols.ts'
import { warnOnDefect } from '../../defect_reporters.ts'
import type { NumberFieldBuilder } from '../fields/number.ts'
import type { RequestContext } from '../../request_context.ts'
import { E_CATEGORY_BAR_VALUE_NOT_NUMBER, E_CATEGORY_BAR_WITHOUT_VALUES } from '../../errors.ts'
import type {
  DefectReporter,
  FieldBuilderContract,
  Nodeable,
  RecordLike,
  ReportDefect,
} from '../../types.ts'

/** The fields of a category bar: the number fields of one record, one segment each. */
export type CategoryBarFieldsInput<Row> = {
  values: readonly NumberFieldBuilder<string, Row>[]
}

/**
 * Builds the category bar chart ([[0190]]): the parts of one total, as one
 * bar with a segment per value and a legend below it. The input is one
 * record, and each number field reads one segment from it. The label of a
 * field names its segment. The author selects the segments and their order,
 * so a segment keeps its colour when its value is zero. The chart has no
 * click target.
 */
export class CategoryBarChartBuilder<
  Row extends RecordLike = RecordLike,
> implements Nodeable<CategoryBarChart> {
  /** The record to show, keyed by field name. */
  #data: Row

  /** The number fields, one segment each, in the order they draw. */
  #values: NumberFieldBuilder<string, never>[] = []

  /** The options the author set. */
  #options: CategoryBarOptions | undefined

  /** Where a value that could not be remapped gets reported. */
  #onDefect: DefectReporter = warnOnDefect

  /** Takes the record to show. Use `charts.categoryBar()` rather than constructing directly. */
  constructor(data: Row) {
    this.#data = data
  }

  /**
   * Sets the values. The kinds are checked when the node is built. This
   * replaces the values.
   */
  setFields(fields: CategoryBarFieldsInput<Row>) {
    this.#values = [...fields.values] as NumberFieldBuilder<string, never>[]
    return this
  }

  /**
   * Sets the options: the scale above the bar, the layout of the legend, and
   * the marker. This replaces the options.
   */
  setOptions(options: CategoryBarOptions) {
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
   * Builds the chart node. At least one value is required, and every value
   * must be a number field, all checked at build so a wrong chart fails when
   * the page is opened in development. The record carries each value under
   * its field name, built through the field's own kind ([[0131]]). Empty
   * options are left off, so the renderer's defaults apply.
   */
  [TO_NODE](ctx: RequestContext): CategoryBarChart {
    if (this.#values.length === 0) {
      throw new E_CATEGORY_BAR_WITHOUT_VALUES()
    }

    const values = this.#values.map((builder) => {
      const node = builder[TO_NODE](ctx)
      if (node.kind !== 'number') {
        throw new E_CATEGORY_BAR_VALUE_NOT_NUMBER([node.name, node.kind])
      }
      return node as NumberField
    })

    const data: RecordRow = {}
    for (const [index, builder] of this.#values.entries()) {
      const node = values[index]!
      const report: ReportDefect = (reason) => {
        this.#onDefect({
          index: 0,
          field: node.name,
          kind: node.kind,
          value: readRecordValue(this.#data, node.name),
          reason,
        })
        return undefined
      }

      const value = (builder as FieldBuilderContract<string, unknown, never>)[VALUE_FOR](
        this.#data as never,
        node,
        report
      )
      if (value !== undefined) {
        data[node.name] = value
      }
    }

    const options = this.#options ?? {}

    return {
      kind: 'category-bar',
      fields: { values },
      ...(Object.keys(options).length > 0 && { options }),
      data,
    } satisfies CategoryBarChart
  }
}
