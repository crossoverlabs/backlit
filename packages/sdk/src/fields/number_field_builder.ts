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
 * Check for three letters before passing the currency code to
 * `Intl.NumberFormat`, which throws `RangeError` for malformed codes.
 */
const CURRENCY_CODE = /^[A-Za-z]{3}$/

/**
 * Simple units supported by `Intl.NumberFormat` under ECMA-402. The protocol
 * package exports only types, so the SDK needs this list to validate units at
 * runtime.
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
 * Build a number field such as stock or score. Field options appear on the
 * node. Options returned by a `configure` callback apply to one record and
 * travel with its value as `{ value, ...options }`.
 *
 * The format determines which options the field and its callbacks accept. For
 * example, integer fields reject `decimals`, and only durations accept
 * `storedUnit`. File sizes and durations each have their own `inputUnit`
 * choices. Plain numbers use `undefined` for `Format`.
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
   * Record key that holds the field value.
   */
  #name: Name

  /**
   * Field format, formatting options, variants and tone.
   */
  #options: NumberFieldOptions

  /**
   * Callbacks that compute options for each record.
   */
  #recordOptions: RecordOptions<Row, NumberFieldRecordOptions>

  /**
   * Type of the normalized field value. This member exists only for type
   * checking.
   *
   * @example
   * ```ts
   * type Value = Exclude<NumberFieldBuilder[typeof FIELD_VALUE], undefined>
   * ```
   */
  declare readonly [FIELD_VALUE]?: number

  /**
   * Type of the record this field reads. This member exists only for type
   * checking.
   *
   * @example
   * ```ts
   * type Row = Parameters<NonNullable<NumberFieldBuilder[typeof FIELD_ROW]>>[0]
   * ```
   */
  declare readonly [FIELD_ROW]?: (row: Row) => void

  /**
   * @param name - Record key that holds the field value
   * @param options - Number format and its options
   * @param recordOptions - Callbacks that compute options for each record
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
   * The record key for this field’s value.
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
   * Return a copy with the callback appended. The callback can return only
   * record options supported by the current format. TypeScript rejects other
   * keys by assigning them the type `never`.
   *
   * @param callback - Returns options for one record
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
   * Return a copy with the updated options. Keep the current format unless the
   * caller specifies another one. TypeScript checks the options against the
   * resulting format and infers `NextFormat` from `format`, since it cannot
   * infer it from the conditional type `NumberFieldOptions`.
   *
   * @param options - Overrides for the current format or options for a new format
   *
   * @example
   * ```ts
   * const score = fields.number('score').configure({ format: 'percent', decimals: 1 })
   * ```
   */
  configure<NextRow = Row, NextFormat extends NumberFieldFormat = Format>(
    options: { format?: NextFormat } & NumberFieldOptions<NoInfer<NextFormat>>
  ): NumberFieldBuilder<Name, NextRow, NextFormat>
  configure<NextRow = Row>(
    optionsOrCallback: NumberFieldOptions | NumberFieldConfigureCallback<NextRow>
  ): NumberFieldBuilder<Name, Row & NextRow, NumberFieldFormat> {
    /**
     * Register the callback for later evaluation on each record.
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
        : { ...this.#getLabelOptions(), ...optionsOrCallback },
      this.#recordOptions.clone()
    )
  }

  /**
   * If the caller omits `format` or keeps the current format, the `configure`
   * overloads restrict the options to those supported by `Format`.
   */
  #isSameFormat(options: NumberFieldOptions): options is NumberFieldOptions<Format> {
    return !('format' in options) || options.format === this.#options.format
  }

  /**
   * Keep the label and description when the format changes. Other options,
   * including variants, may only apply to the previous format.
   */
  #getLabelOptions(): FieldLabelOptions {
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
   * Build the field node for the requested role or its fallback. Include the
   * format and its options. Built-in formats omit tone for inputs. Custom
   * formats retain all options, including variant settings.
   *
   * @param options - Requested role and optional fallback role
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
      ...this.#getFormatOptions(roleAndVariant.role, roleAndVariant.variant),
      ...roleAndVariant,
    }
  }

  /**
   * Normalize the record’s value with the remapper registered for this role.
   * Validate the options for the selected format and omit tone for inputs.
   *
   * Bars require `max`. Sliders require both `min` and `max`. For percentages,
   * bars default to a maximum of 1 and sliders default to a range of 0 to 1.
   * Supply any other required limits on the field or in a `configure` callback
   * to avoid an `InvalidArgumentsException`.
   *
   * @param row - The record to read the value from
   * @param node - Field node returned by `NODE_FOR`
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
     * Inputs ignore the tone supplied by the record.
     */
    if (shouldDropTone) {
      delete recordOptions.tone
    }

    /**
     * The bar needs a maximum to calculate its fill.
     */
    if (isBarWithoutMax) {
      throw new InvalidArgumentsException(
        `The bar for "${this.#name}" requires max. Set it on the field ` +
          'or return it from a configure callback.'
      )
    }

    /**
     * The slider requires both endpoints.
     */
    if (isSliderWithoutRange) {
      throw new InvalidArgumentsException(
        `The slider for "${this.#name}" requires min and max. Supply each limit ` +
          'on the field or in a configure callback.'
      )
    }

    const remapped = remappers.remapField(node, record, record[this.#name], report)

    /**
     * Return nonnumeric values such as `null` without record options.
     */
    if (typeof remapped !== 'number') {
      return remapped
    }

    switch (node.format) {
      case 'currency':
        return this.#buildCurrencyValue(remapped, recordOptions, node, report)
      case 'unit':
        return this.#buildMeasurementValue(remapped, recordOptions, node, report)
      default:
        return this.#applyRecordOptions(remapped, recordOptions)
    }
  }

  /**
   * Only display roles support tone. Inputs omit it.
   */
  #canHaveTone(role: FieldRole): boolean {
    return role !== 'input'
  }

  /**
   * Select the node options for the current format. For custom formats, pass
   * through all options except label and description, which `NODE_FOR` adds.
   */
  #getFormatOptions(role: FieldRole, variant: string | undefined): NumberFormatAndOptions {
    const fieldOptions = this.#options
    const sharedOptions = this.#getSharedNumberOptions(role, variant)

    switch (fieldOptions.format) {
      case undefined:
        return sharedOptions
      case 'integer':
      case 'identifier':
      case 'percent':
        return { format: fieldOptions.format, ...sharedOptions }
      case 'currency': {
        const { currency, minorUnits } = fieldOptions
        return {
          format: fieldOptions.format,
          ...sharedOptions,
          ...(currency !== undefined && { currency }),
          ...(minorUnits !== undefined && { minorUnits }),
        }
      }
      case 'unit': {
        const { unit } = fieldOptions
        return {
          format: fieldOptions.format,
          ...sharedOptions,
          ...(unit !== undefined && { unit }),
        }
      }
      case 'fileSize': {
        const { binary, inputUnit } = fieldOptions
        return {
          format: fieldOptions.format,
          ...sharedOptions,
          ...(binary !== undefined && { binary }),
          ...(inputUnit !== undefined && { inputUnit }),
        }
      }
      case 'duration': {
        const { storedUnit, inputUnit } = fieldOptions
        return {
          format: fieldOptions.format,
          ...sharedOptions,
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
   * Collect options shared by the built-in number formats. Inputs omit tone.
   * Percentages are stored as ratios, so percent sliders default to 0–1 and
   * percent bars default to a maximum of 1.
   */
  #getSharedNumberOptions(role: FieldRole, variant: string | undefined): NumberPlainOptions {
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
   * Return the number directly unless a `configure` callback supplied options
   * for this record. In that case return `{ value, ...recordOptions }`.
   */
  #applyRecordOptions(value: number, recordOptions: Partial<NumberFieldRecordOptions>): unknown {
    /**
     * Include overrides only when a callback supplied them.
     */
    if (Object.keys(recordOptions).length > 0) {
      return { value, ...recordOptions }
    }

    return value
  }

  /**
   * Use the record’s currency code or fall back to the field’s code. Report
   * a defect and return `null` if the code is missing or invalid.
   */
  #buildCurrencyValue(
    value: number,
    recordOptions: Partial<NumberFieldRecordOptions>,
    node: Extract<NumberField, { format: 'currency' }>,
    report: ReportDefect
  ): unknown {
    const currency =
      ('currency' in recordOptions ? recordOptions.currency : undefined) ?? node.currency

    const isCurrencyCode = typeof currency === 'string' && CURRENCY_CODE.test(currency)

    /**
     * Report a missing currency separately from an invalid code.
     */
    if (currency === undefined) {
      report('missing currency code')
      return null
    }

    /**
     * A currency code must contain three letters.
     */
    if (!isCurrencyCode) {
      report(`expected a three-letter currency code, got ${JSON.stringify(currency)}`)
      return null
    }

    return this.#applyRecordOptions(value, recordOptions)
  }

  /**
   * Use the record’s unit or fall back to the field’s unit. Accept a unit
   * supported by `Intl.NumberFormat` or a pair joined by `-per-`. Report a
   * defect and return `null` for missing or invalid units.
   */
  #buildMeasurementValue(
    value: number,
    recordOptions: Partial<NumberFieldRecordOptions>,
    node: Extract<NumberField, { format: 'unit' }>,
    report: ReportDefect
  ): unknown {
    const unit = ('unit' in recordOptions ? recordOptions.unit : undefined) ?? node.unit

    /**
     * Neither the record nor the field specifies a unit.
     */
    if (unit === undefined) {
      report('missing measurement unit')
      return null
    }

    /**
     * Reject units that `Intl.NumberFormat` cannot format.
     */
    if (!this.#isUnit(unit)) {
      report(`expected a unit supported by Intl.NumberFormat, got ${JSON.stringify(unit)}`)
      return null
    }

    return this.#applyRecordOptions(value, recordOptions)
  }

  /**
   * Accept a simple unit or two simple units joined by `-per-`, such as
   * `kilometer-per-hour`.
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
