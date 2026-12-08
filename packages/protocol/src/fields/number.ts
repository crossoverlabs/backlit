/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { Tone } from '../tones.ts'
import type { FieldBase } from './base.ts'
import type { GetFieldRoleAndVariantFor } from './roles.ts'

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
 * The open registry of number formats. A format says what the number is, such
 * as a percentage or an amount of money. A number with no format is a plain
 * number. Each format adds itself here by declaration merging.
 */
export interface NumberFormats {
  /** A whole number, such as a count of seats. It shows no fraction digits. */
  integer: 'integer'
  /**
   * A whole number that names a record and that a person copies, such as an
   * order number. It is not a quantity: no one adds to it or compares its
   * size.
   */
  identifier: 'identifier'
  /**
   * A share of a whole, such as a discount. The value is the ratio: `0.42`
   * shows as "42%". `min` and `max` are ratios too, and `step` is in percent
   * units.
   */
  percent: 'percent'
  /**
   * An amount of money. The value is a number in the currency of `currency`:
   * 1200 USD shows as "$1,200.00", with the fraction digits of the currency.
   * With `minorUnits`, the value is a whole number of the smallest unit, such
   * as cents.
   */
  currency: 'currency'
  /**
   * A measurement, such as a weight or a speed. `unit` gives its unit:
   * 2.4 `kilogram` shows as "2.4 kg", and 88 `kilometer-per-hour` as
   * "88 km/h".
   */
  unit: 'unit'
  /**
   * A size in bytes, such as the size of an uploaded file. It shows in the
   * largest unit that keeps the number at 1 or more, by 1000: 2,450,000
   * shows as "2.45 MB". With `binary`, it divides by 1024. The input edits in
   * `inputUnit`, and `step` is in `inputUnit`. `min` and `max` are bytes.
   */
  fileSize: 'fileSize'
  /**
   * A length of time, such as the length of a call. The value is in seconds,
   * or in milliseconds with `storedUnit: 'millisecond'`. It shows each unit
   * that is not zero: 187,450 seconds shows as "2d 4h 4m 10s". The input
   * edits in `inputUnit`, and `step` is in `inputUnit`. `min` and `max` are
   * in the stored unit.
   */
  duration: 'duration'
}

export type NumberFormat = NumberFormats[keyof NumberFormats]

/**
 * The options of a number. An option set on the field goes on the node. An
 * option set for one record goes with the value of that record, as
 * `NumberRecordValue`.
 */
export type NumberOptions = {
  /**
   * The count of fraction digits. It fixes the count: with `2`, 1.5 shows as
   * "1.50". The input rounds the value to this count.
   */
  decimals?: number
  /** The lowest value of the input. */
  min?: number
  /** The highest value of the input. */
  max?: number
  /** The amount that the step buttons and the arrow keys add. The default is 1. */
  step?: number
  /** Keeps a typed value outside `min` and `max` as it is typed. */
  allowOutOfRange?: boolean
  /**
   * The meaning of the colour of the number, such as `warning` for low
   * stock. The summary role and the detail role show it. The input role has
   * no tone.
   */
  tone?: Tone
  /**
   * Free text before the number, in the language of the person, such as
   * "approx.". It shows with a space before the formatted value: "approx.
   * $49.00". A number with no value shows "—" alone. The input shows it as a
   * fixed marker, and the value does not hold it.
   */
  prefix?: string
  /**
   * Free text after the number, in the language of the person, such as
   * "/ month" or "sets". It shows with a space after the formatted value:
   * "$49.00 / month". A number with no value shows "—" alone. The input shows
   * it as a fixed marker, and the value does not hold it.
   */
  suffix?: string
}

/**
 * The options of a number with the format `currency`. Each one is set on the
 * field, or for one record.
 */
export type NumberCurrencyOptions = {
  /**
   * The ISO 4217 code of the currency, such as `USD`. Money with no currency
   * shows as "—".
   */
  currency?: string
  /**
   * The value is a whole number of the smallest unit of the currency, such as
   * cents for USD. The scale is the fraction digits of the currency: 2 for
   * USD, 0 for JPY and 3 for KWD.
   */
  minorUnits?: boolean
}

/** The unit that the input of a file size edits in. */
export type NumberFileSizeInputUnit = 'kilobyte' | 'megabyte' | 'gigabyte' | 'terabyte'

/**
 * The options of a number with the format `fileSize`. Each one is set on the
 * field, or for one record.
 */
export type NumberFileSizeOptions = {
  /**
   * Divides by 1024 in place of 1000: 2,450,000 bytes shows as "2.34 MB".
   * The labels of the units do not change.
   */
  binary?: boolean
  /**
   * The unit that the input edits in. The default is `megabyte`: 25 typed in
   * the input is 25,000,000 bytes, or 26,214,400 bytes with `binary`.
   */
  inputUnit?: NumberFileSizeInputUnit
}

/** The unit that the value of a duration is in. */
export type NumberDurationStoredUnit = 'second' | 'millisecond'

/** The unit that the input of a duration edits in. */
export type NumberDurationInputUnit = 'second' | 'minute' | 'hour' | 'day'

/**
 * The options of a number with the format `duration`. Each one is set on the
 * field, or for one record.
 */
export type NumberDurationOptions = {
  /**
   * The unit of the value. The default is `second`. With `millisecond`, the
   * value shows its milliseconds too: 1,500 shows as "1s 500ms".
   */
  storedUnit?: NumberDurationStoredUnit
  /**
   * The unit that the input edits in. The default is `minute`: 90 typed in
   * the input is 5,400 seconds, or 5,400,000 milliseconds.
   */
  inputUnit?: NumberDurationInputUnit
}

/**
 * The options of the formats `fileSize` and `duration`, joined. Both formats
 * have `inputUnit`, so it takes the units of each format. An intersection of
 * the two option types makes `inputUnit` `never`.
 */
type NumberInputUnitOptions = Omit<NumberFileSizeOptions, 'inputUnit'> &
  Omit<NumberDurationOptions, 'inputUnit'> & {
    /**
     * The unit that the input edits in. The units of `fileSize` are
     * `NumberFileSizeInputUnit`, and the units of `duration` are
     * `NumberDurationInputUnit`.
     */
    inputUnit?: NumberFileSizeInputUnit | NumberDurationInputUnit
  }

/**
 * A unit of `Intl.NumberFormat`: one of the 45 units of ECMA-402, as
 * `Intl.supportedValuesOf('unit')` gives them, such as `kilogram`.
 */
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

/**
 * The unit of a measurement: a unit of `Intl.NumberFormat`, such as
 * `kilogram`, or two of them joined with `-per-`, such as
 * `kilometer-per-hour`.
 */
export type NumberUnit = NumberSimpleUnit | `${NumberSimpleUnit}-per-${NumberSimpleUnit}`

/**
 * The options of a number with the format `unit`. Each one is set on the
 * field, or for one record.
 */
export type NumberUnitOptions = {
  /**
   * The unit of the measurement, such as `kilogram`. It shows in its short
   * form: "2.4 kg". A measurement with no unit shows as "—".
   */
  unit?: NumberUnit
}

/**
 * The value of a number field when a `configure` callback gives options for
 * one record. With no options for the record, the value is a plain number.
 */
export type NumberRecordValue = Prettify<
  NumberOptions &
    NumberCurrencyOptions &
    NumberUnitOptions &
    NumberInputUnitOptions & {
      value: number
    }
>

/** A number field, as the server sends it for one role. */
export type NumberField = Prettify<
  FieldBase & {
    kind: 'number'
    /** What the number is. With no format, the number is a plain number. */
    format?: NumberFormat
  } & NumberOptions &
    NumberCurrencyOptions &
    NumberUnitOptions &
    NumberInputUnitOptions &
    GetFieldRoleAndVariantFor<'number'>
>
