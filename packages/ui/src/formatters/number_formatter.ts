/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  NumberDurationInputUnit,
  NumberField,
  NumberFileSizeInputUnit,
  NumberPlainOptions,
} from '@usebacklit/protocol'

const CURRENCY_CODE_PATTERN = /^[A-Za-z]{3}$/
const FILE_SIZE_UNITS = [
  'byte',
  'kilobyte',
  'megabyte',
  'gigabyte',
  'terabyte',
  'petabyte',
] as const
const FILE_SIZE_INPUT_POWERS: Record<NumberFileSizeInputUnit, number> = {
  kilobyte: 1,
  megabyte: 2,
  gigabyte: 3,
  terabyte: 4,
}
const DURATION_INPUT_SECONDS: Record<NumberDurationInputUnit, number> = {
  second: 1,
  minute: 60,
  hour: 3600,
  day: 86_400,
}

type NumberMarkers = { prefix?: string; suffix?: string }

type MarkerSpec = {
  format: Intl.NumberFormatOptions
  type: 'currency' | 'unit' | 'percentSign'
}

type ValueScale = {
  toDisplayValue: (value: number | null) => number | null
  toFormValue: (inputValue: number | null) => number | null
  toInputLimit: (limit: number | undefined) => number | undefined
}

const IDENTITY_SCALE: ValueScale = {
  toDisplayValue: (value) => value,
  toFormValue: (inputValue) => inputValue,
  toInputLimit: (limit) => limit,
}

/** Result of formatting a number field value for display. */
export type FormattedNumberValue =
  | { kind: 'empty'; defect?: string | undefined }
  | { kind: 'identifier'; value: string }
  | {
      kind: 'duration'
      parts: Partial<Record<Intl.DurationFormatUnit, number>> | null
      format?: Intl.DurationFormatOptions | undefined
    }
  | {
      kind: 'number'
      value: number
      format: Intl.NumberFormatOptions
      allowCompact: boolean
    }

/** Resolved formatting, converted limits, unit conversions, affixes, and defect for a number input. */
export type ResolvedNumberInput = {
  /** Field passed to slider labels (strips `format` when falling back to plain). */
  field: Extract<NumberField, { role: 'input' }>
  format: Intl.NumberFormatOptions
  min: number | undefined
  max: number | undefined
  toDisplayValue: (value: number | null) => number | null
  toFormValue: (inputValue: number | null) => number | null
  prefix?: string | undefined
  suffix?: string | undefined
  steppers?: boolean | undefined
  monospace?: boolean | undefined
  defect?: string | undefined
}

/**
 * Formats number field values for display and resolves scaling, Intl options,
 * locale markers, and validation defects for number inputs across all formats.
 */
export class NumberFormatter<F extends NumberField = NumberField> {
  readonly #field: F

  constructor(field: F) {
    this.#field = field
  }

  /**
   * Format a bar share (`value / max`) as a whole-number percentage, or return
   * `undefined` when `max` is missing or nonpositive.
   */
  formatSharePercentage(value: number): string | undefined {
    const max = this.#field.max
    if (max === undefined || max <= 0) {
      return undefined
    }
    return new Intl.NumberFormat(undefined, {
      style: 'percent',
      maximumFractionDigits: 0,
    }).format(value / max)
  }

  /** Format a raw value for display according to `field.format`. */
  formatValue(value: unknown): FormattedNumberValue {
    const field = this.#field

    if (field.format === 'duration') {
      if (typeof value !== 'number') {
        return { kind: 'duration', parts: null }
      }
      return this.#formatDuration(value, field.storedUnit)
    }

    if (typeof value !== 'number') {
      return { kind: 'empty' }
    }

    switch (field.format) {
      case 'identifier':
        return { kind: 'identifier', value: String(value) }
      case 'integer':
        return {
          kind: 'number',
          value,
          format: { maximumFractionDigits: 0 },
          allowCompact: true,
        }
      case 'percent':
        return {
          kind: 'number',
          value,
          format: {
            style: 'percent',
            ...this.#fractionDigits(field.decimals, { maximumFractionDigits: 1 }),
          },
          allowCompact: true,
        }
      case 'currency':
        return this.#formatCurrency(value, field)
      case 'unit':
        return this.#formatUnit(value, field)
      case 'fileSize':
        return this.#formatFileSize(value, field)
      default: {
        const { decimals }: NumberPlainOptions = field
        return {
          kind: 'number',
          value,
          format: this.#fractionDigits(decimals),
          allowCompact: true,
        }
      }
    }
  }

  /**
   * Resolve formatting, converted limits, unit conversions, affixes, and
   * validation defects for an input field. Pass `includeMarkers: false` when
   * rendering a slider so input-only `formatToParts` work is skipped.
   */
  resolveInput(
    this: NumberFormatter<Extract<NumberField, { role: 'input' }>>,
    options?: { includeMarkers?: boolean }
  ): ResolvedNumberInput {
    const field = this.#field
    const includeMarkers = options?.includeMarkers ?? true

    switch (field.format) {
      case 'identifier':
        return {
          field,
          format: { useGrouping: false, maximumFractionDigits: 0 },
          min: field.min,
          max: field.max,
          toDisplayValue: IDENTITY_SCALE.toDisplayValue,
          toFormValue: IDENTITY_SCALE.toFormValue,
          steppers: false,
          monospace: true,
          prefix: field.prefix,
        }
      case 'integer':
        return this.#buildInput(field, IDENTITY_SCALE, includeMarkers, {
          format: { maximumFractionDigits: 0 },
        })
      case 'percent':
        return this.#buildInput(field, this.#percentScale(field.decimals), includeMarkers, {
          format: this.#fractionDigits(field.decimals),
          marker: { format: { style: 'percent' }, type: 'percentSign' },
        })
      case 'currency':
        return this.#resolveCurrencyInput(field, includeMarkers)
      case 'unit':
        return this.#resolveUnitInput(field, includeMarkers)
      case 'fileSize':
        return this.#resolveFileSizeInput(field, includeMarkers)
      case 'duration':
        return this.#resolveDurationInput(field, includeMarkers)
      default: {
        const { decimals }: NumberPlainOptions = field
        return this.#buildInput(field, IDENTITY_SCALE, includeMarkers, {
          format: this.#fractionDigits(decimals),
        })
      }
    }
  }

  #buildInput(
    field: Extract<NumberField, { role: 'input' }>,
    scale: ValueScale,
    includeMarkers: boolean,
    options: {
      format: Intl.NumberFormatOptions
      marker?: MarkerSpec | undefined
      defect?: string | undefined
    }
  ): ResolvedNumberInput {
    const affixes = includeMarkers
      ? this.#wrapAffixes(field, options.marker ? this.#extractMarkers(options.marker) : {})
      : {}

    return {
      field,
      format: options.format,
      min: scale.toInputLimit(field.min),
      max: scale.toInputLimit(field.max),
      toDisplayValue: scale.toDisplayValue,
      toFormValue: scale.toFormValue,
      ...affixes,
      defect: options.defect,
    }
  }

  /**
   * Scale between whole stored units (cents, bytes, seconds, milliseconds) and
   * a larger edited unit by a constant factor, rounding edits back to whole
   * stored units.
   */
  #linearScale(factor: number): ValueScale {
    return {
      toDisplayValue: (value) => (value === null ? null : value / factor),
      toFormValue: (inputValue) => (inputValue === null ? null : Math.round(inputValue * factor)),
      toInputLimit: (limit) => (limit === undefined ? undefined : limit / factor),
    }
  }

  /**
   * Convert between a stored ratio (e.g. `0.29`) and an edited percentage (`29`).
   * Rounds to 15 significant digits in both directions to avoid floating-point
   * artifacts such as `0.29 * 100 === 28.999999999999996`.
   */
  #percentScale(decimals: number | undefined): ValueScale {
    const roundValue = (value: number, digits: number | undefined): number => {
      const rounded = Number.parseFloat(value.toPrecision(15))
      return digits === undefined ? rounded : Number(rounded.toFixed(digits))
    }

    return {
      toDisplayValue: (ratio) => (ratio === null ? null : roundValue(ratio * 100, decimals)),
      toFormValue: (inputValue) =>
        inputValue === null
          ? null
          : roundValue(inputValue / 100, decimals === undefined ? undefined : decimals + 2),
      toInputLimit: (ratio) =>
        ratio === undefined ? undefined : roundValue(ratio * 100, undefined),
    }
  }

  #fractionDigits(
    decimals: number | undefined,
    defaults: Intl.NumberFormatOptions = {}
  ): Intl.NumberFormatOptions {
    if (decimals === undefined) {
      return defaults
    }
    return { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
  }

  /**
   * Extract the locale-positioned currency symbol, unit label, or percent sign
   * from `Intl.NumberFormat.formatToParts(1)` so inputs can render it outside
   * the editable number text.
   */
  #extractMarkers(spec: MarkerSpec): NumberMarkers {
    const parts = new Intl.NumberFormat(undefined, spec.format).formatToParts(1)
    const numberIndex = parts.findIndex((part) => part.type === 'integer')
    const prefix = parts
      .slice(0, numberIndex)
      .filter((part) => part.type === spec.type)
      .map((part) => part.value)
      .join('')
    const suffix = parts
      .slice(numberIndex + 1)
      .filter((part) => part.type === spec.type)
      .map((part) => part.value)
      .join('')

    return {
      ...(prefix !== '' && { prefix }),
      ...(suffix !== '' && { suffix }),
    }
  }

  /**
   * Combine field `prefix`/`suffix` with format markers, keeping markers next to
   * the number (e.g. `"approx. $"` or `"€ / Monat"`).
   */
  #wrapAffixes(field: NumberPlainOptions, markers: NumberMarkers): NumberMarkers {
    const prefixParts = [field.prefix, markers.prefix].filter(
      (text): text is string => text !== undefined && text !== ''
    )
    const suffixParts = [markers.suffix, field.suffix].filter(
      (text): text is string => text !== undefined && text !== ''
    )

    return {
      ...(prefixParts.length > 0 && { prefix: prefixParts.join(' ') }),
      ...(suffixParts.length > 0 && { suffix: suffixParts.join(' ') }),
    }
  }

  #isSupportedUnit(unit: string | undefined): unit is string {
    if (unit === undefined) {
      return false
    }
    try {
      new Intl.NumberFormat(undefined, { style: 'unit', unit })
      return true
    } catch (error) {
      if (error instanceof RangeError) {
        return false
      }
      throw error
    }
  }

  #currencyDefaultDigits(currency: string): number {
    return (
      new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency,
      }).resolvedOptions().maximumFractionDigits ?? 2
    )
  }

  #formatCurrency(
    value: number,
    field: Extract<NumberField, { format: 'currency' }>
  ): FormattedNumberValue {
    const currency = field.currency
    if (currency === undefined || !CURRENCY_CODE_PATTERN.test(currency)) {
      return {
        kind: 'empty',
        defect: `field "${field.name}" requires a three-letter currency code. Showing "—".`,
      }
    }

    const displayValue =
      field.minorUnits === true ? value / 10 ** this.#currencyDefaultDigits(currency) : value

    return {
      kind: 'number',
      value: displayValue,
      format: { style: 'currency', currency, ...this.#fractionDigits(field.decimals) },
      allowCompact: true,
    }
  }

  #resolveCurrencyInput(
    field: Extract<NumberField, { role: 'input'; format: 'currency' }>,
    includeMarkers: boolean
  ): ResolvedNumberInput {
    const currency = field.currency
    if (currency === undefined || !CURRENCY_CODE_PATTERN.test(currency)) {
      const { format: _format, ...plainField } = field
      return this.#buildInput(plainField, IDENTITY_SCALE, includeMarkers, {
        format: this.#fractionDigits(field.decimals),
        defect: `field "${field.name}" requires a three-letter currency code. Using the plain number format.`,
      })
    }

    const defaultDigits = this.#currencyDefaultDigits(currency)
    const scale =
      field.minorUnits === true ? this.#linearScale(10 ** defaultDigits) : IDENTITY_SCALE
    return this.#buildInput(field, scale, includeMarkers, {
      format: this.#fractionDigits(field.decimals, this.#fractionDigits(defaultDigits)),
      marker: { format: { style: 'currency', currency }, type: 'currency' },
    })
  }

  #formatUnit(
    value: number,
    field: Extract<NumberField, { format: 'unit' }>
  ): FormattedNumberValue {
    if (!this.#isSupportedUnit(field.unit)) {
      return {
        kind: 'empty',
        defect: `field "${field.name}" requires a unit supported by Intl.NumberFormat. Showing "—".`,
      }
    }

    return {
      kind: 'number',
      value,
      format: {
        style: 'unit',
        unit: field.unit,
        unitDisplay: 'short',
        ...this.#fractionDigits(field.decimals),
      },
      allowCompact: true,
    }
  }

  #resolveUnitInput(
    field: Extract<NumberField, { role: 'input'; format: 'unit' }>,
    includeMarkers: boolean
  ): ResolvedNumberInput {
    if (!this.#isSupportedUnit(field.unit)) {
      const { format: _format, ...plainField } = field
      return this.#buildInput(plainField, IDENTITY_SCALE, includeMarkers, {
        format: this.#fractionDigits(field.decimals),
        defect: `field "${field.name}" requires a unit supported by Intl.NumberFormat. Using the plain number format.`,
      })
    }

    return this.#buildInput(field, IDENTITY_SCALE, includeMarkers, {
      format: this.#fractionDigits(field.decimals),
      marker: { format: { style: 'unit', unit: field.unit, unitDisplay: 'short' }, type: 'unit' },
    })
  }

  #formatFileSize(
    bytes: number,
    field: Extract<NumberField, { format: 'fileSize' }>
  ): FormattedNumberValue {
    const base = field.binary === true ? 1024 : 1000
    const absoluteBytes = Math.abs(bytes)
    const lastUnitIndex = FILE_SIZE_UNITS.length - 1

    let unitIndex = 0
    while (unitIndex < lastUnitIndex && absoluteBytes >= base ** (unitIndex + 1)) {
      unitIndex++
    }

    const scaled = absoluteBytes / base ** unitIndex
    const rounded =
      field.decimals === undefined
        ? Number(scaled.toPrecision(3))
        : Number(scaled.toFixed(field.decimals))
    if (unitIndex < lastUnitIndex && rounded >= 1000) {
      unitIndex++
    }

    return {
      kind: 'number',
      value: bytes / base ** unitIndex,
      format: {
        style: 'unit',
        unit: FILE_SIZE_UNITS[unitIndex],
        unitDisplay: 'short',
        ...this.#fractionDigits(field.decimals, { maximumSignificantDigits: 3 }),
      },
      allowCompact: false,
    }
  }

  #resolveFileSizeInput(
    field: Extract<NumberField, { role: 'input'; format: 'fileSize' }>,
    includeMarkers: boolean
  ): ResolvedNumberInput {
    const requested = field.inputUnit ?? 'megabyte'
    const isValid = Object.hasOwn(FILE_SIZE_INPUT_POWERS, requested)
    const unit: NumberFileSizeInputUnit = isValid ? requested : 'megabyte'
    const base = field.binary === true ? 1024 : 1000
    const factor = base ** FILE_SIZE_INPUT_POWERS[unit]

    return this.#buildInput(field, this.#linearScale(factor), includeMarkers, {
      format: this.#fractionDigits(field.decimals),
      marker: { format: { style: 'unit', unit, unitDisplay: 'short' }, type: 'unit' },
      defect: isValid
        ? undefined
        : `field "${field.name}" does not support the input unit ${JSON.stringify(field.inputUnit)}. Using megabytes.`,
    })
  }

  #formatDuration(
    value: number,
    storedUnit: 'second' | 'millisecond' | undefined
  ): FormattedNumberValue {
    const total = Math.round(value)
    const isMilliseconds = storedUnit === 'millisecond'
    const seconds = isMilliseconds ? Math.trunc(total / 1000) : total

    return {
      kind: 'duration',
      parts: {
        days: Math.trunc(seconds / 86_400),
        hours: Math.trunc((seconds % 86_400) / 3600),
        minutes: Math.trunc((seconds % 3600) / 60),
        seconds: seconds % 60,
        ...(isMilliseconds && { milliseconds: total % 1000 }),
      },
      format: { style: 'narrow', ...(total === 0 && { secondsDisplay: 'always' }) },
    }
  }

  #resolveDurationInput(
    field: Extract<NumberField, { role: 'input'; format: 'duration' }>,
    includeMarkers: boolean
  ): ResolvedNumberInput {
    const requested = field.inputUnit ?? 'minute'
    const isValid = Object.hasOwn(DURATION_INPUT_SECONDS, requested)
    const unit: NumberDurationInputUnit = isValid ? requested : 'minute'
    const factor = DURATION_INPUT_SECONDS[unit] * (field.storedUnit === 'millisecond' ? 1000 : 1)

    return this.#buildInput(field, this.#linearScale(factor), includeMarkers, {
      format: {},
      marker: { format: { style: 'unit', unit, unitDisplay: 'short' }, type: 'unit' },
      defect: isValid
        ? undefined
        : `field "${field.name}" does not support the input unit ${JSON.stringify(field.inputUnit)}. Using minutes.`,
    })
  }
}
