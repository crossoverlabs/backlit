/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'
import type {
  FieldRole,
  NumberField,
  NumberFormatAndOptions,
  NumberPlainOptions,
  NumberSimpleUnit,
} from '@usebacklit/protocol'

import { FieldBuilder } from './field_builder.ts'
import { remappers } from '../field_remappers/main.ts'
import { RecordOptions } from '../record_options/record_options.ts'
import { FIELD_NAME, NODE_FOR, VALUE_FOR } from '../symbols.ts'
import type { FIELD_ROW, FIELD_VALUE } from '../symbols.ts'
import type {
  FieldBuilderContract,
  FieldLabelOptions,
  FieldNodeOptions,
  NumberFieldConfigureCallback,
  NumberFieldFormat,
  NumberFieldOptions,
  NumberFieldRecordOptions,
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
 * `storedUnit` only with `duration`. `inputUnit` takes the units of its
 * format: `fileSize` or `duration`.
 */
export class NumberFieldBuilder<
  Name extends string = string,
  Row = unknown,
  Format extends NumberFieldFormat = undefined,
>
  extends FieldBuilder
  implements FieldBuilderContract<Name, number, Row>
{
  /**
   * The name of the field, which is the key of its value in a record
   */
  #name: Name

  /**
   * The options of the field: its format, the options of the format, its
   * variants and its tone
   */
  #options: NumberFieldOptions

  /**
   * The `configure` callbacks that give options for each record
   */
  #recordOptions: RecordOptions<Row, NumberFieldRecordOptions>

  /**
   * The value that the field sends, at the type level only
   */
  declare readonly [FIELD_VALUE]?: number

  /**
   * The row that the field reads, at the type level only
   */
  declare readonly [FIELD_ROW]?: (row: Row) => void

  /**
   * @param name - The name of the field, which is the key of its value in a record
   * @param options - The format of the field, and the options of that format
   * @param recordOptions - The `configure` callbacks that give options for each record
   *
   * @example
   * ```ts
   * const stock = new NumberFieldBuilder('stock', { format: 'integer' })
   * ```
   */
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

  /**
   * The name of the field, so a resource can look the field up by it.
   *
   * @example
   * ```ts
   * const name = stock[FIELD_NAME]
   * ```
   */
  get [FIELD_NAME](): Name {
    return this.#name
  }

  /**
   * Returns a configured copy with a per-record callback appended, leaving
   * this field unchanged. The callback returns only the record options of the
   * format: each other key is `never`.
   *
   * @param callback - Gives the options of one record
   *
   * @example
   * ```ts
   * const total = fields
   *   .number('total', { format: 'currency' })
   *   .configure((order: Order) => ({ currency: order.currency }))
   * ```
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
   * new `format`, and they take only the options of that format. `format` is
   * also the place where TypeScript infers `NextFormat`, because it does not
   * infer it through `NumberFieldOptions`, a conditional type.
   *
   * @param options - The options to merge over the options of the field, or
   * the options of a new format
   *
   * @example
   * ```ts
   * const score = fields.number('score').configure({ format: 'percent', decimals: 1 })
   * ```
   */
  configure<R = Row, NextFormat extends NumberFieldFormat = Format>(
    options: { format?: NextFormat } & NumberFieldOptions<NoInfer<NextFormat>>
  ): NumberFieldBuilder<Name, R, NextFormat>
  configure<NextRow = Row>(
    optionsOrCallback: NumberFieldOptions | NumberFieldConfigureCallback<NextRow>
  ): NumberFieldBuilder<Name, Row & NextRow, NumberFieldFormat> {
    /**
     * A callback adds the options of each record
     */
    if (typeof optionsOrCallback === 'function') {
      return new NumberFieldBuilder<Name, Row & NextRow, NumberFieldFormat>(
        this.#name,
        { ...this.#options },
        this.#recordOptions.with(optionsOrCallback)
      )
    }

    return new NumberFieldBuilder<Name, Row & NextRow, NumberFieldFormat>(
      this.#name,
      this.#isSameFormat(optionsOrCallback)
        ? { ...this.#options, ...optionsOrCallback }
        : { ...this.#baseOptions(), ...optionsOrCallback },
      this.#recordOptions.clone()
    )
  }

  /**
   * Tells if the options of a `configure` call keep the format of the field:
   * they give no `format`, or they give the same one. The overloads of
   * `configure` type the options for the format that they give, so options
   * that keep the format take only the options of `Format`.
   */
  #isSameFormat(options: NumberFieldOptions): options is NumberFieldOptions<Format> {
    return !('format' in options) || options.format === this.#options.format
  }

  /**
   * Gives `label` and `description` of the field, when it sets them. A new
   * format keeps only these options, because each other option, also each
   * variant option, can belong only to the old format.
   */
  #baseOptions(): FieldLabelOptions {
    const { label, description } = this.#options
    return {
      ...(label !== undefined && { label }),
      ...(description !== undefined && { description }),
    }
  }

  /**
   * Returns an independent copy with the same configuration and callbacks.
   *
   * @example
   * ```ts
   * const copy = stock.clone()
   * ```
   */
  clone(): NumberFieldBuilder<Name, Row, Format> {
    return new NumberFieldBuilder<Name, Row, Format>(
      this.#name,
      { ...this.#options },
      this.#recordOptions.clone()
    )
  }

  /**
   * Builds the node in the role that the block asks for, or in its fallback
   * role. The node carries the format and each option that the field sets.
   * A built-in format leaves out `tone` in the input role. A format that an
   * app adds sends each option, also its variant options.
   *
   * @param options - The role that the block asks for, and its fallback role
   *
   * @example
   * ```ts
   * const node = stock[NODE_FOR]({ role: 'summary' })
   * ```
   */
  [NODE_FOR](options: FieldNodeOptions): NumberField {
    const { label, description } = this.#options
    const roleAndVariant = this.resolveRoleAndVariant('number', this.#name, options, this.#options)

    return {
      kind: 'number',
      name: this.#name,
      label: label ?? '',
      ...(description !== undefined && { description }),
      ...this.#formatAndOptions(roleAndVariant.role, roleAndVariant.variant),
      ...roleAndVariant,
    }
  }

  /**
   * Builds the value for one record: the raw value normalized through the
   * remapper registry for the role of the node. The method of the format of
   * the node checks the options of that format and builds the value. The
   * input role leaves out the tone of the record.
   *
   * A bar needs `max`, from the field or from the record. It throws
   * `InvalidArgumentsException` when neither gives one. A slider needs `min`
   * and `max`, each from the field or from the record. It throws
   * `InvalidArgumentsException` when one of them is missing.
   *
   * @param row - The record to read the value from
   * @param node - The node that `NODE_FOR` gave
   * @param report - Receives the defect when the value cannot be converted
   *
   * @example
   * ```ts
   * const value = stock[VALUE_FOR](product, node, report)
   * ```
   */
  [VALUE_FOR](row: Row, node: NumberField, report: ReportDefect): unknown {
    const record = row as Record<string, unknown>
    const recordOptions = this.#recordOptions.forRow(row)
    const variant = 'variant' in node ? node.variant : undefined
    const hasMin = node.min !== undefined || recordOptions.min !== undefined
    const hasMax = node.max !== undefined || recordOptions.max !== undefined
    const shouldDropTone = !this.#canHaveTone(node.role) && 'tone' in recordOptions
    const isBarWithoutMax = variant === 'bar' && !hasMax
    const isSliderWithoutRange = variant === 'slider' && (!hasMin || !hasMax)

    /**
     * The input role edits the number, so the tone of the record stays out
     */
    if (shouldDropTone) {
      delete recordOptions.tone
    }

    /**
     * A bar fills against `max`, so it cannot show with no `max`
     */
    if (isBarWithoutMax) {
      throw new InvalidArgumentsException(
        `The number field "${this.#name}" shows a bar, but it has no max. Set max on the field, ` +
          'or return it from a configure callback.'
      )
    }

    /**
     * A slider picks between `min` and `max`, so it cannot show with no range
     */
    if (isSliderWithoutRange) {
      throw new InvalidArgumentsException(
        `The number field "${this.#name}" shows a slider, but it has no min or no max. Set min ` +
          'and max on the field, or return them from a configure callback.'
      )
    }

    const remapped = remappers.remapField(node, record, record[this.#name], report)

    /**
     * A value that is not a number, such as `null`, has no options
     */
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
  #canHaveTone(role: FieldRole): boolean {
    return role !== 'input'
  }

  /**
   * Gives the format of the field and the options of that format that go on
   * the node. The SDK does not know the options of a format that an app
   * adds, so such a format gives each option of the field, with no filter.
   * `NODE_FOR` writes the label and the description.
   */
  #formatAndOptions(role: FieldRole, variant: string | undefined): NumberFormatAndOptions {
    const fieldOptions = this.#options
    const plain = this.#plainNodeOptions(role, variant)

    switch (fieldOptions.format) {
      case undefined:
        return plain
      case 'integer':
      case 'identifier':
      case 'percent':
        return { format: fieldOptions.format, ...plain }
      case 'currency': {
        const { currency, minorUnits } = fieldOptions
        return {
          format: fieldOptions.format,
          ...plain,
          ...(currency !== undefined && { currency }),
          ...(minorUnits !== undefined && { minorUnits }),
        }
      }
      case 'unit': {
        const { unit } = fieldOptions
        return {
          format: fieldOptions.format,
          ...plain,
          ...(unit !== undefined && { unit }),
        }
      }
      case 'fileSize': {
        const { binary, inputUnit } = fieldOptions
        return {
          format: fieldOptions.format,
          ...plain,
          ...(binary !== undefined && { binary }),
          ...(inputUnit !== undefined && { inputUnit }),
        }
      }
      case 'duration': {
        const { storedUnit, inputUnit } = fieldOptions
        return {
          format: fieldOptions.format,
          ...plain,
          ...(storedUnit !== undefined && { storedUnit }),
          ...(inputUnit !== undefined && { inputUnit }),
        }
      }
      default: {
        const { label: _label, description: _description, ...options } = fieldOptions
        return options
      }
    }
  }

  /**
   * Gives the options of a plain number that the field sets, for the node.
   * The input role has no tone. A percentage is already a share of 1: a bar
   * of a percentage fills against 1, and a slider of a percentage picks
   * between 0 and 1, when the field sets no `max` or no `min`.
   */
  #plainNodeOptions(role: FieldRole, variant: string | undefined): NumberPlainOptions {
    const fieldOptions: NumberPlainOptions & { format?: NumberFieldFormat } = this.#options
    const { decimals, step, allowOutOfRange, tone, prefix, suffix } = fieldOptions
    const isPercent = fieldOptions.format === 'percent'
    const shouldDefaultMin = fieldOptions.min === undefined && isPercent && variant === 'slider'
    const shouldDefaultMax =
      fieldOptions.max === undefined && isPercent && (variant === 'bar' || variant === 'slider')
    const min = shouldDefaultMin ? 0 : fieldOptions.min
    const max = shouldDefaultMax ? 1 : fieldOptions.max

    return {
      ...(decimals !== undefined && { decimals }),
      ...(min !== undefined && { min }),
      ...(max !== undefined && { max }),
      ...(step !== undefined && { step }),
      ...(allowOutOfRange !== undefined && { allowOutOfRange }),
      ...(tone !== undefined && this.#canHaveTone(role) && { tone }),
      ...(prefix !== undefined && { prefix }),
      ...(suffix !== undefined && { suffix }),
    }
  }

  /**
   * Builds the value of a number: the number, or `{ value, ...options }` when
   * the `configure` callbacks return an option for the record, in each role.
   */
  #numberValue(value: number, recordOptions: Partial<NumberFieldRecordOptions>): unknown {
    /**
     * An option of the record goes with the value
     */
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
    node: Extract<NumberField, { format: 'currency' }>,
    report: ReportDefect
  ): unknown {
    const currency =
      ('currency' in recordOptions ? recordOptions.currency : undefined) ?? node.currency

    const isCurrencyCode = typeof currency === 'string' && CURRENCY_CODE.test(currency)

    /**
     * Money with no currency
     */
    if (currency === undefined) {
      report('money has no currency')
      return null
    }

    /**
     * A currency that is not a code of three letters
     */
    if (!isCurrencyCode) {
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
    node: Extract<NumberField, { format: 'unit' }>,
    report: ReportDefect
  ): unknown {
    const unit = ('unit' in recordOptions ? recordOptions.unit : undefined) ?? node.unit

    /**
     * A measurement with no unit
     */
    if (unit === undefined) {
      report('a measurement has no unit')
      return null
    }

    /**
     * A unit that `Intl.NumberFormat` does not know
     */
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
    /**
     * Only a string can name a unit
     */
    if (typeof name !== 'string') {
      return false
    }

    const parts = name.split('-per-')
    return parts.length <= 2 && parts.every((part) => SIMPLE_UNITS.has(part))
  }
}
