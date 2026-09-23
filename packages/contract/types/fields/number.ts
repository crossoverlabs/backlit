/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { FieldBase } from './base.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'

/**
 * What a number value is ([[0166]]), keyed by format name. Each entry is
 * the format and the options that belong to it, flat on the field, the way
 * a date's options sit beside its precision ([[0158]]). An option is fixed
 * for every record when it sits on the node; when the node omits it, each
 * value carries its own beside the number ([[0132]]).
 *
 * An extension adds a format by merging into this interface.
 */
export interface NumberFormats {
  /** A whole count. */
  integer: { format: 'integer' }
  /**
   * A key a person copies and compares by eye ([[0199]]). It draws its
   * digits as they are, with no grouping and no fraction, and with a copy
   * control.
   */
  identifier: { format: 'identifier' }
  /** A ratio of one: `0.42` is 42 percent. */
  percent: { format: 'percent'; decimals?: number }
  /** An amount of money. `currency` is the ISO 4217 code. */
  currency: { format: 'currency'; currency?: string; decimals?: number }
  /** A count against a total. `max` is the total. */
  progress: { format: 'progress'; max?: number }
}

/**
 * The fraction digits a display pins ([[0167]]): `2` shows two on every
 * value, `0` rounds to a whole number. It belongs to the formats whose
 * value can carry a fraction — a plain number, a percent, a currency — and
 * is absent from an integer and a progress count. Absent means the
 * format's default, which for a currency strips a fraction that is zero.
 */
export type NumberDecimals = number

export type NumberFormat = keyof NumberFormats

/**
 * The data half of a currency whose code is not on the node: the amount
 * with its own code beside it ([[0132]]). When the node carries the code,
 * values are plain numbers instead.
 */
export type CurrencyFormatValue = {
  value: number
  currency: string
}

/**
 * The data half of a progress whose total is not on the node: the count
 * with its own total beside it ([[0132]]). When the node carries the
 * total, values are plain numbers instead.
 */
export type ProgressFormatValue = {
  value: number
  max: number
}

/**
 * The ways of showing a number ([[0167]]). What a number is lives on
 * `format` ([[0166]]); a variant composes with any format. `compact` draws
 * the figure in the locale's compact notation, 12.5K for 12,480. The
 * interface is open so an extension can add a way of showing a number.
 */
export interface NumberDisplayVariants {
  compact: 'compact'
}

export type NumberDisplayVariant = NumberDisplayVariants[keyof NumberDisplayVariants]

type NumberFieldBase = FieldBase &
  GetFieldRoleOptionsFor<'number'> & {
    kind: 'number'
    step?: number
  }

/**
 * A number field: the base with one format and that format's options, or
 * no format for a plain decimal number, which takes `decimals` too. The
 * union is on `format`, so an option is accepted only with the format it
 * belongs to.
 */
export type NumberField =
  | Prettify<NumberFieldBase & { format?: undefined; decimals?: NumberDecimals }>
  | { [Format in NumberFormat]: Prettify<NumberFieldBase & NumberFormats[Format]> }[NumberFormat]
