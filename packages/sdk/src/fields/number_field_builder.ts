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
} from '@usebacklit/protocol'

import { FieldBuilder } from './field_builder.ts'
import { remappers } from '../field_remappers/main.ts'
import { RecordOptions } from '../record_options/record_options.ts'
import { FIELD_NAME, NODE_FOR, VALUE_FOR } from '../symbols.ts'
import type { FIELD_VALUE } from '../symbols.ts'
import type {
  FieldBuilderContract,
  FieldNodeOptions,
  NumberFieldConfigureCallback,
  NumberFieldConfigureOptions,
  NumberFieldFormat,
  NumberFieldOptions,
  NumberFieldRecordOptions,
  ReportDefect,
} from '../types/main.ts'

/**
 * Three-letter ISO currency code checked before handing values to
 * `Intl.NumberFormat`, which throws `RangeError` for malformed codes.
 */
const CURRENCY_CODE = /^[A-Za-z]{3}$/

/**
 * Simple measurement units supported by `Intl.NumberFormat` in this runtime.
 */
const SUPPORTED_UNITS: ReadonlySet<string> = new Set(Intl.supportedValuesOf('unit'))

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
    options?: { format?: Format } & NumberFieldOptions<NoInfer<Format>>,
    recordOptions = new RecordOptions<Row, NumberFieldRecordOptions>()
  ) {
    super()
    this.#name = name
    this.#options = options ?? {}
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
   * Return a copy with the updated options, leaving this field unchanged. The
   * format is fixed when the field is created.
   *
   * @param options - Overrides for the current format
   *
   * @example
   * ```ts
   * const score = fields.number('score', { format: 'percent' }).configure({ decimals: 1 })
   * ```
   */
  configure(options: NumberFieldConfigureOptions<Format>): NumberFieldBuilder<Name, Row, Format>
  configure<NextRow = Row>(
    optionsOrCallback:
      | NumberFieldConfigureOptions<Format>
      | NumberFieldConfigureCallback<NextRow, Format>
  ): NumberFieldBuilder<Name, Row & NextRow, Format> {
    /**
     * Register the callback for later evaluation on each record.
     */
    if (typeof optionsOrCallback === 'function') {
      return new NumberFieldBuilder<Name, Row & NextRow, Format>(
        this.#name,
        { ...this.#options } as { format?: Format } & NumberFieldOptions<NoInfer<Format>>,
        this.#recordOptions.with(optionsOrCallback)
      )
    }

    return new NumberFieldBuilder<Name, Row & NextRow, Format>(
      this.#name,
      { ...this.#options, ...optionsOrCallback } as { format?: Format } & NumberFieldOptions<
        NoInfer<Format>
      >,
      this.#recordOptions.clone()
    )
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
      { ...this.#options } as { format?: Format } & NumberFieldOptions<NoInfer<Format>>,
      this.#recordOptions.clone()
    )
  }

  /**
   * Build the field node for the requested role or its fallback. Include the
   * format and its options. Inputs omit tone. Custom formats pass through their
   * options and omit label, description, variant settings, and (for inputs)
   * tone.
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

    const remapped = remappers.remapField(node, row as Record<string, unknown>, report)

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
   * through all options except label, description, variant settings, and (for
   * inputs) tone.
   */
  #getFormatOptions(role: FieldRole, variant: string | undefined): NumberFormatAndOptions {
    const fieldOptions = this.#options

    switch (fieldOptions.format) {
      case undefined:
        return this.#getSharedNumberOptions(role, variant)
      case 'integer':
      case 'identifier':
      case 'percent':
        return {
          format: fieldOptions.format,
          ...this.#getSharedNumberOptions(role, variant),
        }
      case 'currency': {
        const { currency, minorUnits } = fieldOptions
        return {
          format: fieldOptions.format,
          ...this.#getSharedNumberOptions(role, variant),
          ...(currency !== undefined && { currency }),
          ...(minorUnits !== undefined && { minorUnits }),
        }
      }
      case 'unit': {
        const { unit } = fieldOptions
        return {
          format: fieldOptions.format,
          ...this.#getSharedNumberOptions(role, variant),
          ...(unit !== undefined && { unit }),
        }
      }
      case 'fileSize': {
        const { binary, inputUnit } = fieldOptions
        return {
          format: fieldOptions.format,
          ...this.#getSharedNumberOptions(role, variant),
          ...(binary !== undefined && { binary }),
          ...(inputUnit !== undefined && { inputUnit }),
        }
      }
      case 'duration': {
        const { storedUnit, inputUnit } = fieldOptions
        return {
          format: fieldOptions.format,
          ...this.#getSharedNumberOptions(role, variant),
          ...(storedUnit !== undefined && { storedUnit }),
          ...(inputUnit !== undefined && { inputUnit }),
        }
      }
      default: {
        return Object.fromEntries(
          Object.entries(fieldOptions).filter(([key, value]) => {
            if (value === undefined || key === 'label' || key === 'description') {
              return false
            }
            if (key.endsWith('Variant')) {
              return false
            }
            return key !== 'tone' || this.#canHaveTone(role)
          })
        ) as NumberFormatAndOptions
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

    if (!this.#validateCurrency(currency, report)) {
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

    if (!this.#validateUnit(unit, report)) {
      return null
    }

    return this.#applyRecordOptions(value, recordOptions)
  }

  /**
   * Check that a currency code is a three-letter ISO string, reporting a defect
   * otherwise.
   */
  #validateCurrency(value: unknown, report: ReportDefect): boolean {
    if (value === undefined) {
      report('missing currency code')
      return false
    }

    if (typeof value !== 'string' || !CURRENCY_CODE.test(value)) {
      report(`expected a three-letter currency code, got ${this.#renderValue(value)}`)
      return false
    }

    return true
  }

  /**
   * Check that a measurement unit is a supported simple unit or a `-per-` pair
   * of supported simple units, reporting a defect otherwise.
   */
  #validateUnit(value: unknown, report: ReportDefect): boolean {
    if (value === undefined) {
      report('missing measurement unit')
      return false
    }

    const parts = typeof value === 'string' ? value.split('-per-') : []
    const isValid =
      parts.length > 0 && parts.length <= 2 && parts.every((part) => SUPPORTED_UNITS.has(part))

    if (!isValid) {
      report(`expected a unit supported by Intl.NumberFormat, got ${this.#renderValue(value)}`)
      return false
    }

    return true
  }

  /**
   * Format an invalid runtime value for defect messages.
   */
  #renderValue(value: unknown): string {
    if (typeof value === 'number' || typeof value === 'bigint' || typeof value === 'symbol') {
      return String(value)
    }

    try {
      return JSON.stringify(value) ?? String(value)
    } catch (error) {
      if (error instanceof TypeError) {
        return String(value)
      }
      throw error
    }
  }
}
