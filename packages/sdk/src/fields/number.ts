/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  FieldRole,
  NumberCurrencyOptions,
  NumberDurationOptions,
  NumberField,
  NumberFileSizeOptions,
  NumberSimpleUnit,
  NumberUnitOptions,
} from '@usebacklit/protocol'

import { FieldBuilder } from './field_builder.ts'
import { E_MISSING_BAR_MAX, E_MISSING_SLIDER_RANGE } from '../errors.ts'
import { remappers } from '../field_remappers/main.ts'
import { RecordOptions } from '../record_options/record_options.ts'
import { FIELD_NAME, NODE_FOR, VALUE_FOR } from '../symbols.ts'
import type { FIELD_ROW, FIELD_VALUE } from '../symbols.ts'
import type {
  FieldBuilderContract,
  FieldNodeOptions,
  GetFieldRoleOptionsFor,
  NumberBarMax,
  NumberFieldConfigureCallback,
  NumberFieldFormat,
  NumberFieldOptions,
  NumberFieldRecordOptions,
  NumberSliderRange,
  ReportDefect,
} from '../types/main.ts'

/**
 * The form of an ISO 4217 currency code: three letters. `Intl.NumberFormat`
 * throws a `RangeError` for a code of any other form.
 */
const CURRENCY_CODE = /^[A-Za-z]{3}$/

/**
 * The 45 units of `Intl.NumberFormat`, as ECMA-402 fixes them. `protocol`
 * holds no values, so the check of a unit at run time reads this list.
 * `Intl.NumberFormat` throws a `RangeError` for another name.
 */
const SIMPLE_UNITS: ReadonlySet<string> = new Set<NumberSimpleUnit>([
  'acre',
  'bit',
  'byte',
  'celsius',
  'centimeter',
  'day',
  'degree',
  'fahrenheit',
  'fluid-ounce',
  'foot',
  'gallon',
  'gigabit',
  'gigabyte',
  'gram',
  'hectare',
  'hour',
  'inch',
  'kilobit',
  'kilobyte',
  'kilogram',
  'kilometer',
  'liter',
  'megabit',
  'megabyte',
  'meter',
  'microsecond',
  'mile',
  'mile-scandinavian',
  'milliliter',
  'millimeter',
  'millisecond',
  'minute',
  'month',
  'nanosecond',
  'ounce',
  'percent',
  'petabyte',
  'pound',
  'second',
  'stone',
  'terabit',
  'terabyte',
  'week',
  'yard',
  'year',
])

/**
 * Builds a number field, such as the stock of a product or a score. An option
 * set on the field goes on the node. An option that a `configure` callback
 * sets for one record goes with the value of that record, as
 * `{ value, ...options }`.
 *
 * `Format` is the format of the field, or `undefined` for a plain number. The
 * options and the `configure` callbacks accept only the options of that
 * format, such as no `decimals` with `integer`, `currency` only with
 * `currency`, `unit` only with `unit`, `binary` only with `fileSize`, and
 * `storedUnit` only with `duration`. `inputUnit` takes the units of
 * `fileSize` or of `duration`.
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
  #recordOptions: RecordOptions<Row, NumberFieldRecordOptions>

  declare readonly [FIELD_VALUE]?: number

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(
    name: Name,
    options: NumberFieldOptions = {},
    recordOptions = new RecordOptions<Row, NumberFieldRecordOptions>()
  ) {
    super()
    this.#name = name
    this.#options = options
    this.#recordOptions = recordOptions
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  /**
   * Returns a configured copy with a per-record callback appended, leaving
   * this field unchanged. The callback returns only the record options of the
   * format: each other key is `never`.
   */
  configure<
    NextRow = Row,
    Options extends NumberFieldRecordOptions<Format> = NumberFieldRecordOptions<Format>,
  >(
    callback: (row: NextRow) => Options & {
      [Key in keyof Options]: Key extends keyof NumberFieldRecordOptions<Format>
        ? Options[Key]
        : never
    }
  ): NumberFieldBuilder<Name, Row & NextRow, Format>
  /**
   * Returns a configured copy with updated options, leaving this field
   * unchanged. The options keep the format of the field unless they give a
   * new `format`. `bar` in any role requires `max`, and `slider` requires
   * `min` and `max`, except with `percent`. `Variant` is the union of the variants that the options give, in each
   * role of the number kind, the roles that an app adds too.
   */
  configure<R = Row, NextFormat extends NumberFieldFormat = Format, Variant extends string = never>(
    options: { format?: NextFormat } & {
      [Option in keyof GetFieldRoleOptionsFor<'number'>]?: Variant
    } & NumberFieldOptions<NoInfer<NextFormat>> &
      NumberBarMax<NoInfer<NextFormat>, NoInfer<Variant>> &
      NumberSliderRange<NoInfer<NextFormat>, NoInfer<Variant>>
  ): NumberFieldBuilder<Name, R, NextFormat>
  configure<NextRow = Row>(
    optionsOrCallback: NumberFieldOptions | NumberFieldConfigureCallback<NextRow>
  ): NumberFieldBuilder<Name, Row & NextRow, NumberFieldFormat> {
    if (typeof optionsOrCallback === 'function') {
      return new NumberFieldBuilder<Name, Row & NextRow, NumberFieldFormat>(
        this.#name,
        { ...this.#options },
        this.#recordOptions.with(optionsOrCallback)
      )
    }

    return new NumberFieldBuilder<Name, Row & NextRow, NumberFieldFormat>(
      this.#name,
      { ...this.#options, ...optionsOrCallback } as NumberFieldOptions,
      this.#recordOptions.clone()
    )
  }

  /** Returns an independent copy with the same configuration and callbacks. */
  clone(): NumberFieldBuilder<Name, Row, Format> {
    return new NumberFieldBuilder<Name, Row, Format>(
      this.#name,
      { ...this.#options },
      this.#recordOptions.clone()
    )
  }

  /**
   * Builds the node in the role that the block asks for, or in its fallback
   * role. The node carries each option that the field sets, except `tone`
   * in the input role. The method of the format of the field gives the
   * options of that format.
   */
  [NODE_FOR](options: FieldNodeOptions): NumberField {
    const fieldOptions = this.#options
    const { label, description, format, decimals, step, allowOutOfRange, tone, prefix, suffix } =
      fieldOptions
    const roleAndVariant = this.resolveRoleAndVariant('number', this.#name, options, fieldOptions)
    const variant = roleAndVariant.variant
    const isPercent = format === 'percent'

    /*
     * A percentage is already a share of 1. A bar of a percentage fills
     * against 1, and a slider of a percentage picks between 0 and 1, when the
     * field sets no `max` or no `min`.
     */
    const min =
      fieldOptions.min === undefined && isPercent && variant === 'slider' ? 0 : fieldOptions.min
    const max =
      fieldOptions.max === undefined && isPercent && (variant === 'bar' || variant === 'slider')
        ? 1
        : fieldOptions.max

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
      ...(tone !== undefined && this.#acceptsTone(roleAndVariant.role) && { tone }),
      ...(prefix !== undefined && { prefix }),
      ...(suffix !== undefined && { suffix }),
      ...this.#formatNodeOptions(),
      ...roleAndVariant,
    } as NumberField
  }

  /**
   * Builds the value for one record: the raw value normalized through the
   * remapper registry for the role of the node. The method of the format of
   * the node checks the options of that format and builds the value. The
   * input role leaves out the tone of the record.
   *
   * A bar needs `max`, from the field or from the record. It throws
   * `E_MISSING_BAR_MAX` when neither gives one. A slider needs `min` and
   * `max`, each from the field or from the record. It throws
   * `E_MISSING_SLIDER_RANGE` when one of them is missing.
   */
  [VALUE_FOR](row: Row, node: NumberField, report: ReportDefect): unknown {
    const record = row as Record<string, unknown>
    const recordOptions = this.#recordOptions.forRow(row)
    if (!this.#acceptsTone(node.role)) {
      delete recordOptions.tone
    }

    if (
      'variant' in node &&
      node.variant === 'bar' &&
      node.max === undefined &&
      recordOptions.max === undefined
    ) {
      throw new E_MISSING_BAR_MAX([this.#name])
    }

    if (
      'variant' in node &&
      node.variant === 'slider' &&
      ((node.min === undefined && recordOptions.min === undefined) ||
        (node.max === undefined && recordOptions.max === undefined))
    ) {
      throw new E_MISSING_SLIDER_RANGE([this.#name])
    }

    const remapped = remappers.remapField(node, record, record[this.#name], report)

    if (typeof remapped !== 'number') {
      return remapped
    }

    switch (node.format) {
      case 'currency':
        return this.#currencyValue(remapped, recordOptions, node, report)
      case 'unit':
        return this.#unitValue(remapped, recordOptions, node, report)
      default:
        return this.#numberValue(remapped, recordOptions)
    }
  }

  /**
   * Tells if a node in `role` carries a tone. The input role edits the
   * number, so it has no tone. Each other role shows the number in the colour
   * of its tone.
   */
  #acceptsTone(role: FieldRole): boolean {
    return role !== 'input'
  }

  /**
   * Gives the options of the format of the field that go on the node. A
   * format with no options of its own gives none.
   */
  #formatNodeOptions():
    | NumberCurrencyOptions
    | NumberUnitOptions
    | NumberFileSizeOptions
    | NumberDurationOptions {
    const fieldOptions = this.#options

    switch (fieldOptions.format) {
      case 'currency':
        return this.#currencyNodeOptions(fieldOptions)
      case 'unit':
        return this.#unitNodeOptions(fieldOptions)
      case 'fileSize':
        return this.#fileSizeNodeOptions(fieldOptions)
      case 'duration':
        return this.#durationNodeOptions(fieldOptions)
      default:
        return {}
    }
  }

  /** Gives the currency and `minorUnits` that the field sets, for the node. */
  #currencyNodeOptions(fieldOptions: NumberFieldOptions<'currency'>): NumberCurrencyOptions {
    const { currency, minorUnits } = fieldOptions

    return {
      ...(currency !== undefined && { currency }),
      ...(minorUnits !== undefined && { minorUnits }),
    }
  }

  /** Gives the unit that the field sets, for the node. */
  #unitNodeOptions(fieldOptions: NumberFieldOptions<'unit'>): NumberUnitOptions {
    const { unit } = fieldOptions

    return {
      ...(unit !== undefined && { unit }),
    }
  }

  /** Gives `binary` and the `inputUnit` that the field sets, for the node. */
  #fileSizeNodeOptions(fieldOptions: NumberFieldOptions<'fileSize'>): NumberFileSizeOptions {
    const { binary, inputUnit } = fieldOptions

    return {
      ...(binary !== undefined && { binary }),
      ...(inputUnit !== undefined && { inputUnit }),
    }
  }

  /** Gives the `storedUnit` and the `inputUnit` that the field sets, for the node. */
  #durationNodeOptions(fieldOptions: NumberFieldOptions<'duration'>): NumberDurationOptions {
    const { storedUnit, inputUnit } = fieldOptions

    return {
      ...(storedUnit !== undefined && { storedUnit }),
      ...(inputUnit !== undefined && { inputUnit }),
    }
  }

  /**
   * Builds the value of a number: the number, or `{ value, ...options }` when
   * the `configure` callbacks return an option for the record, in each role.
   */
  #numberValue(value: number, recordOptions: Partial<NumberFieldRecordOptions>): unknown {
    if (Object.keys(recordOptions).length > 0) {
      return { value, ...recordOptions }
    }

    return value
  }

  /**
   * Builds the value of money. Money needs a currency of three letters, from
   * the record or from the field. With no currency, or with a code of another
   * form, the value is `null`, and a defect is reported.
   */
  #currencyValue(
    value: number,
    recordOptions: Partial<NumberFieldRecordOptions>,
    node: NumberField,
    report: ReportDefect
  ): unknown {
    const currency =
      ('currency' in recordOptions ? recordOptions.currency : undefined) ?? node.currency

    if (currency === undefined) {
      report('money has no currency')
      return null
    }
    if (typeof currency !== 'string' || !CURRENCY_CODE.test(currency)) {
      report(`expected a currency code of three letters, got ${JSON.stringify(currency)}`)
      return null
    }

    return this.#numberValue(value, recordOptions)
  }

  /**
   * Builds the value of a measurement. A measurement needs a unit of
   * `Intl.NumberFormat`, or two of them joined with `-per-`, from the record
   * or from the field. With no unit, or with another name, the value is
   * `null`, and a defect is reported.
   */
  #unitValue(
    value: number,
    recordOptions: Partial<NumberFieldRecordOptions>,
    node: NumberField,
    report: ReportDefect
  ): unknown {
    const unit = ('unit' in recordOptions ? recordOptions.unit : undefined) ?? node.unit

    if (unit === undefined) {
      report('a measurement has no unit')
      return null
    }
    if (!this.#isUnit(unit)) {
      report(`expected a unit of Intl.NumberFormat, got ${JSON.stringify(unit)}`)
      return null
    }

    return this.#numberValue(value, recordOptions)
  }

  /**
   * Tells if a name is a unit of `Intl.NumberFormat`: one of the 45 units, or
   * two of them joined with `-per-`, such as `kilometer-per-hour`.
   */
  #isUnit(name: unknown): boolean {
    if (typeof name !== 'string') {
      return false
    }

    const parts = name.split('-per-')
    return parts.length <= 2 && parts.every((part) => SIMPLE_UNITS.has(part))
  }
}
