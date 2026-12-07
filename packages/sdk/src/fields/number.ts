/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberField } from '@usebacklit/protocol'

import { FieldBuilder } from './field_builder.ts'
import { remappers } from '../field_remappers/main.ts'
import { FIELD_NAME, NODE_FOR, VALUE_FOR } from '../symbols.ts'
import type { FIELD_ROW, FIELD_VALUE } from '../symbols.ts'
import type {
  FieldBuilderContract,
  FieldNodeOptions,
  NumberFieldConfigureCallback,
  NumberFieldOptions,
  NumberFieldRecordOptions,
  ReportDefect,
} from '../types/main.ts'

/**
 * Builds a number field, such as the stock of a product or a score. An option
 * set on the field goes on the node. An option that a `configure` callback
 * sets for one record goes with the value of that record, as
 * `{ value, ...options }`.
 */
export class NumberFieldBuilder<Name extends string = string, Row = unknown>
  extends FieldBuilder
  implements FieldBuilderContract<Name, number, Row>
{
  #name: Name
  #options: NumberFieldOptions
  #callbacks: NumberFieldConfigureCallback<Row>[]

  declare readonly [FIELD_VALUE]?: number

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(
    name: Name,
    options: NumberFieldOptions = {},
    callbacks: NumberFieldConfigureCallback<Row>[] = []
  ) {
    super()
    this.#name = name
    this.#options = options
    this.#callbacks = callbacks
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /** Returns a configured copy with a per-record callback appended, leaving this field unchanged. */
  configure<NextRow = Row>(
    callback: NumberFieldConfigureCallback<NextRow>
  ): NumberFieldBuilder<Name, Row & NextRow>
  /** Returns a configured copy with updated options, leaving this field unchanged. */
  configure<R = Row>(options: NumberFieldOptions): NumberFieldBuilder<Name, R>
  configure<NextRow = Row>(
    optionsOrCallback: NumberFieldOptions | NumberFieldConfigureCallback<NextRow>
  ): NumberFieldBuilder<Name, Row & NextRow> {
    const callbacks = this.#callbacks as unknown as NumberFieldConfigureCallback<Row & NextRow>[]

    if (typeof optionsOrCallback === 'function') {
      return new NumberFieldBuilder<Name, Row & NextRow>(this.#name, { ...this.#options }, [
        ...callbacks,
        optionsOrCallback as unknown as NumberFieldConfigureCallback<Row & NextRow>,
      ])
    }

    return new NumberFieldBuilder<Name, Row & NextRow>(
      this.#name,
      { ...this.#options, ...optionsOrCallback },
      [...callbacks]
    )
  }

  /** Returns an independent copy with the same configuration and callbacks. */
  clone(): NumberFieldBuilder<Name, Row> {
    return new NumberFieldBuilder(this.#name, { ...this.#options }, [...this.#callbacks])
  }

  /**
   * Builds the node in the role that the block asks for, or in its fallback
   * role. The node carries each option that the field sets.
   */
  [NODE_FOR](options: FieldNodeOptions): NumberField {
    const { label, description, format, decimals, min, max, step, allowOutOfRange } = this.#options

    return {
      kind: 'number',
      name: this.#name,
      label: label ?? '',
      ...(description !== undefined && { description }),
      ...(format !== undefined && { format }),
      ...(decimals !== undefined && { decimals }),
      ...(min !== undefined && { min }),
      ...(max !== undefined && { max }),
      ...(step !== undefined && { step }),
      ...(allowOutOfRange !== undefined && { allowOutOfRange }),
      ...this.resolveRoleAndVariant('number', this.#name, options, this.#options),
    } as NumberField
  }

  /**
   * Builds the value for one record: the raw value normalized through the
   * remapper registry for the role of the node. In a role that shows the
   * value, a number is wrapped as `{ value, ...options }` when the `configure`
   * callbacks return an option for the record. The input role gets only the
   * number.
   */
  [VALUE_FOR](row: Row, node: NumberField, report: ReportDefect): unknown {
    const record = row as Record<string, unknown>
    const remapped = remappers.remapField(node, record, record[this.#name], report)

    const recordOptions: NumberFieldRecordOptions = {}
    for (const callback of this.#callbacks) {
      for (const [option, value] of Object.entries(callback(row))) {
        if (value !== undefined) {
          Object.assign(recordOptions, { [option]: value })
        }
      }
    }

    if (
      typeof remapped === 'number' &&
      node.role !== 'input' &&
      Object.keys(recordOptions).length > 0
    ) {
      return { value: remapped, ...recordOptions }
    }

    return remapped
  }
}
