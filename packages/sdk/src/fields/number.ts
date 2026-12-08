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
  NumberFieldFormat,
  NumberFieldOptions,
  ReportDefect,
} from '../types/main.ts'

/**
 * The form of an ISO 4217 currency code: three letters. `Intl.NumberFormat`
 * throws a `RangeError` for a code of any other form.
 */
const CURRENCY_CODE = /^[A-Za-z]{3}$/

/**
 * Builds a number field, such as the stock of a product or a score. An option
 * set on the field goes on the node. An option that a `configure` callback
 * sets for one record goes with the value of that record, as
 * `{ value, ...options }`.
 *
 * `Format` is the format of the field, or `undefined` for a plain number. The
 * options and the `configure` callbacks accept only the options of that
 * format, such as no `decimals` with `integer`, and `currency` only with
 * `currency`.
 */
export class NumberFieldBuilder<
  Name extends string = string,
  Row = unknown,
  Format extends NumberFieldFormat = undefined,
>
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
    callback: NumberFieldConfigureCallback<NextRow, Format>
  ): NumberFieldBuilder<Name, Row & NextRow, Format>
  /**
   * Returns a configured copy with updated options, leaving this field
   * unchanged. The options keep the format of the field unless they give a
   * new `format`.
   */
  configure<R = Row, NextFormat extends NumberFieldFormat = Format>(
    options: { format?: NextFormat } & NumberFieldOptions<NoInfer<NextFormat>>
  ): NumberFieldBuilder<Name, R, NextFormat>
  configure<NextRow = Row>(
    optionsOrCallback: NumberFieldOptions | NumberFieldConfigureCallback<NextRow>
  ): NumberFieldBuilder<Name, Row & NextRow, NumberFieldFormat> {
    const callbacks = this.#callbacks as unknown as NumberFieldConfigureCallback<Row & NextRow>[]

    if (typeof optionsOrCallback === 'function') {
      return new NumberFieldBuilder<Name, Row & NextRow, NumberFieldFormat>(
        this.#name,
        { ...this.#options },
        [...callbacks, optionsOrCallback as unknown as NumberFieldConfigureCallback<Row & NextRow>]
      )
    }

    return new NumberFieldBuilder<Name, Row & NextRow, NumberFieldFormat>(
      this.#name,
      { ...this.#options, ...optionsOrCallback } as NumberFieldOptions,
      [...callbacks]
    )
  }

  /** Returns an independent copy with the same configuration and callbacks. */
  clone(): NumberFieldBuilder<Name, Row, Format> {
    return new NumberFieldBuilder<Name, Row, Format>(this.#name, { ...this.#options }, [
      ...this.#callbacks,
    ])
  }

  /**
   * Builds the node in the role that the block asks for, or in its fallback
   * role. The node carries each option that the field sets.
   */
  [NODE_FOR](options: FieldNodeOptions): NumberField {
    const fieldOptions = this.#options
    const { label, description, format, decimals, min, max, step, allowOutOfRange } = fieldOptions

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
      ...('currency' in fieldOptions &&
        fieldOptions.currency !== undefined && { currency: fieldOptions.currency }),
      ...('minorUnits' in fieldOptions &&
        fieldOptions.minorUnits !== undefined && { minorUnits: fieldOptions.minorUnits }),
      ...this.resolveRoleAndVariant('number', this.#name, options, fieldOptions),
    } as NumberField
  }

  /**
   * Builds the value for one record: the raw value normalized through the
   * remapper registry for the role of the node. A number is wrapped as
   * `{ value, ...options }` when the `configure` callbacks return an option
   * for the record, in each role.
   *
   * Money needs a currency of three letters, from the record or from the
   * field. With no currency, or with a code of another form, the value is
   * `null`, and a defect is reported.
   */
  [VALUE_FOR](row: Row, node: NumberField, report: ReportDefect): unknown {
    const record = row as Record<string, unknown>
    const remapped = remappers.remapField(node, record, record[this.#name], report)

    const recordOptions: Record<string, unknown> = {}
    for (const callback of this.#callbacks) {
      for (const [option, value] of Object.entries(callback(row))) {
        if (value !== undefined) {
          recordOptions[option] = value
        }
      }
    }

    if (typeof remapped !== 'number') {
      return remapped
    }

    if (node.format === 'currency') {
      const currency = recordOptions.currency ?? node.currency
      if (currency === undefined) {
        report('money has no currency')
        return null
      }
      if (typeof currency !== 'string' || !CURRENCY_CODE.test(currency)) {
        report(`expected a currency code of three letters, got ${JSON.stringify(currency)}`)
        return null
      }
    }

    if (Object.keys(recordOptions).length > 0) {
      return { value: remapped, ...recordOptions }
    }

    return remapped
  }
}
