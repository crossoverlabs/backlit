/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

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
 * The value of a number field when a `configure` callback gives options for
 * one record. With no options for the record, the value is a plain number.
 */
export type NumberRecordValue = Prettify<
  NumberOptions &
    NumberCurrencyOptions &
    NumberDurationOptions & {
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
    NumberDurationOptions &
    GetFieldRoleAndVariantFor<'number'>
>
