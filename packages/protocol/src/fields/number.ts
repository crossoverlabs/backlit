/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from '../tones.ts'
import type { FieldBase } from './base.ts'
import type { GetFieldRoleAndVariantFor } from './roles.ts'

type Prettify<T> = { [K in keyof T]: T[K] } & {}

/** The Summary role variants of a number field. The default is `plain`. */
export interface NumberSummaryVariants {
  plain: 'plain'
  bar: 'bar'
  compact: 'compact'
}

export type NumberSummaryVariant = NumberSummaryVariants[keyof NumberSummaryVariants]

/** The Detail role variants of a number field. The default is `plain`. */
export interface NumberDetailVariants {
  plain: 'plain'
  bar: 'bar'
}

export type NumberDetailVariant = NumberDetailVariants[keyof NumberDetailVariants]

/** The Input role variants of a number field. The default is `input`. */
export interface NumberInputVariants {
  input: 'input'
  slider: 'slider'
}

export type NumberInputVariant = NumberInputVariants[keyof NumberInputVariants]

/**
 * Plain numbers have no format. Other formats reuse these options and can
 * exclude individual properties with `Omit`. Field defaults belong on the node.
 * Record-specific overrides travel with the value in `NumberRecordValue`.
 */
export type NumberPlainOptions = {
  /** Fixed number of decimal places for display and rounding input. */
  decimals?: number
  /** The lowest value of the input. */
  min?: number
  /** The highest value of the input. */
  max?: number
  /** Increment for step buttons and arrow keys. Defaults to 1. */
  step?: number
  /** Allow users to enter a value outside the configured range. */
  allowOutOfRange?: boolean
  /**
   * Use a tone such as `warning` for low stock in the Summary and Detail
   * roles. Inputs ignore the tone.
   */
  tone?: Tone
  /**
   * Text before the formatted number, as in "approx. $49.00". Omit the prefix
   * for missing display values. Inputs show it outside the editable value.
   */
  prefix?: string
  /**
   * Text after the formatted number, as in "$49.00 / month". Omit the suffix
   * for missing display values. Inputs show it outside the editable value.
   */
  suffix?: string
}

/** Whole numbers have no decimal places, so `integer` excludes `decimals`. */
export type NumberIntegerOptions = Omit<NumberPlainOptions, 'decimals'>

/**
 * An identifier names a record. It has no tone, and the copy chip supports only
 * a prefix.
 */
export type NumberIdentifierOptions = Omit<NumberIntegerOptions, 'tone' | 'suffix'>

/** Store the value and limits as ratios. Specify the step in percentage points. */
export type NumberPercentOptions = NumberPlainOptions

/**
 * Currency fields add `currency` and `minorUnits` to the plain number options.
 * Each can vary by record.
 */
export type NumberCurrencyOptions = Prettify<
  NumberPlainOptions & {
    /**
     * ISO 4217 currency code, such as `USD`. Display a dash if the code is
     * missing.
     */
    currency?: string
    /**
     * Store whole minor units, such as cents for USD. The conversion uses the
     * currency’s decimal places, such as 2 for USD, 0 for JPY and 3 for KWD.
     */
    minorUnits?: boolean
  }
>

/** Unit for editing a file size. */
export type NumberFileSizeInputUnit = 'kilobyte' | 'megabyte' | 'gigabyte' | 'terabyte'

/**
 * File sizes add `binary` and `inputUnit` to the plain number options. Each can
 * vary by record.
 */
export type NumberFileSizeOptions = Prettify<
  NumberPlainOptions & {
    /**
     * Scale by powers of 1024 instead of 1000 while keeping the same labels. For
     * example, 2,450,000 bytes becomes "2.34 MB".
     */
    binary?: boolean
    /**
     * Default to megabytes. Entering 25 stores 25,000,000 bytes by default or
     * 26,214,400 bytes with `binary`.
     */
    inputUnit?: NumberFileSizeInputUnit
  }
>

/** Unit for storing a duration. */
export type NumberDurationStoredUnit = 'second' | 'millisecond'

/** Unit for editing a duration. */
export type NumberDurationInputUnit = 'second' | 'minute' | 'hour' | 'day'

/**
 * Durations add `storedUnit` and `inputUnit` to the plain number options. Both
 * can vary by record. Durations round to whole stored units, so they exclude
 * `decimals`.
 */
export type NumberDurationOptions = Prettify<
  Omit<NumberPlainOptions, 'decimals'> & {
    /** Storage unit. Defaults to seconds. */
    storedUnit?: NumberDurationStoredUnit
    /**
     * Default to minutes. Entering 90 stores 5,400 seconds or 5,400,000
     * milliseconds.
     */
    inputUnit?: NumberDurationInputUnit
  }
>

/** A simple unit supported by `Intl.NumberFormat`, such as `kilogram`. */
export type NumberSimpleUnit =
  | 'acre'
  | 'bit'
  | 'byte'
  | 'celsius'
  | 'centimeter'
  | 'day'
  | 'degree'
  | 'fahrenheit'
  | 'fluid-ounce'
  | 'foot'
  | 'gallon'
  | 'gigabit'
  | 'gigabyte'
  | 'gram'
  | 'hectare'
  | 'hour'
  | 'inch'
  | 'kilobit'
  | 'kilobyte'
  | 'kilogram'
  | 'kilometer'
  | 'liter'
  | 'megabit'
  | 'megabyte'
  | 'meter'
  | 'microsecond'
  | 'mile'
  | 'mile-scandinavian'
  | 'milliliter'
  | 'millimeter'
  | 'millisecond'
  | 'minute'
  | 'month'
  | 'nanosecond'
  | 'ounce'
  | 'percent'
  | 'petabyte'
  | 'pound'
  | 'second'
  | 'stone'
  | 'terabit'
  | 'terabyte'
  | 'week'
  | 'yard'
  | 'year'

/** A simple unit or two units joined by `-per-`, such as `kilometer-per-hour`. */
export type NumberUnit = NumberSimpleUnit | `${NumberSimpleUnit}-per-${NumberSimpleUnit}`

/** Measurements add a `unit` to the plain number options. It can vary by record. */
export type NumberUnitOptions = Prettify<
  NumberPlainOptions & {
    /**
     * The unit name, such as `kilogram`. Use its short label ("2.4 kg") or
     * display a dash if the unit is missing.
     */
    unit?: NumberUnit
  }
>

/**
 * Map each number format to the options it supports. Numbers without a format
 * use `NumberPlainOptions`.
 *
 * Add a format through declaration merging. Use `Omit` to exclude unsupported
 * options.
 *
 * ```ts
 * declare module '@usebacklit/protocol' {
 *   interface NumberFormats {
 *     rank: Omit<NumberPlainOptions, 'decimals'>
 *   }
 * }
 * ```
 */
export interface NumberFormats {
  /** A whole number, such as a count of seats. It shows no fraction digits. */
  integer: NumberIntegerOptions
  /** A whole number that identifies a record, such as an order number. */
  identifier: NumberIdentifierOptions
  /**
   * A ratio such as a discount. The value 0.42 represents 42%. Limits are ratios
   * and the step is in percentage points.
   */
  percent: NumberPercentOptions
  /**
   * A monetary amount in the specified currency. With `minorUnits`, store an
   * integer count of the smallest unit, such as cents.
   */
  currency: NumberCurrencyOptions
  /** A measurement such as weight in kilograms or speed in kilometers per hour. */
  unit: NumberUnitOptions
  /**
   * Store the size and limits in bytes. Use `inputUnit` for editing and
   * stepping. Display units scale by powers of 1000 or, with `binary`, 1024.
   */
  fileSize: NumberFileSizeOptions
  /**
   * Store the duration and limits in seconds by default or in milliseconds with
   * `storedUnit: 'millisecond'`. Use `inputUnit` for editing and stepping.
   */
  duration: NumberDurationOptions
}

/** The name of a number format, such as `currency`. */
export type NumberFormat = Extract<keyof NumberFormats, string>

/**
 * Match each format to its allowed options. For example, a percentage cannot
 * specify a currency. Without a format, use `NumberPlainOptions`.
 *
 * @example
 * ```ts
 * const stock: NumberFormatAndOptions = { max: 100 }
 * const price: NumberFormatAndOptions = { format: 'currency', currency: 'USD' }
 * ```
 */
export type NumberFormatAndOptions =
  | Prettify<{ format?: never } & NumberPlainOptions>
  | {
      [Format in NumberFormat]: Prettify<{ format: Format } & NumberFormats[Format]>
    }[NumberFormat]

/** Options for the specified format. Use `undefined` for plain numbers. */
type NumberOptionsOf<Format extends NumberFormatAndOptions['format']> = Format extends NumberFormat
  ? NumberFormats[Format]
  : NumberPlainOptions

/**
 * Pair a number with the options returned by a record’s `configure` callback.
 * Omitting the type argument allows every format. If the callback provides no
 * overrides, send the number directly.
 *
 * @example
 * ```ts
 * const price: NumberRecordValue<'currency'> = { value: 1200, currency: 'USD' }
 * ```
 */
export type NumberRecordValue<
  Format extends NumberFormatAndOptions['format'] = NumberFormatAndOptions['format'],
> = Format extends unknown ? Prettify<{ value: number } & NumberOptionsOf<Format>> : never

/** A number field, as the server sends it for one role. */
export type NumberField = FieldBase & {
  kind: 'number'
} & GetFieldRoleAndVariantFor<'number'> &
  NumberFormatAndOptions
