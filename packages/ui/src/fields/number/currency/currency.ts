/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberField } from '@usebacklit/protocol'

import type { NumberMarkers } from '../affixes.ts'
import { FormatMarker } from '../format_marker.ts'
import type { NumberScale } from '../number_scale.ts'
import { SameUnitScale } from '../same_unit_scale.ts'
import { MinorUnitScale } from './minor_unit_scale.ts'

/** A currency code: three letters. */
const CURRENCY_CODE_PATTERN = /^[A-Za-z]{3}$/

/**
 * Use a three-letter currency code to look up the localized symbol and default
 * decimal places.
 */
export class Currency {
  #code: string

  private constructor(code: string) {
    this.#code = code
  }

  /** Return `undefined` if the field lacks a three-letter currency code. */
  static fromField(field: Extract<NumberField, { format: 'currency' }>): Currency | undefined {
    if (field.currency === undefined || !CURRENCY_CODE_PATTERN.test(field.currency)) {
      return undefined
    }
    return new Currency(field.currency)
  }

  /** The code of three letters, such as `USD`. */
  get code(): string {
    return this.#code
  }

  /** Default decimal places for this currency, such as 2 for USD or 0 for JPY. */
  fractionDigits(): number {
    return (
      new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: this.#code,
      }).resolvedOptions().maximumFractionDigits ?? 2
    )
  }

  /**
   * Place the symbol before or after the amount according to the locale. If
   * `Intl` has no symbol for a code such as "USX", it displays the code.
   */
  marker(): NumberMarkers {
    return new FormatMarker({ style: 'currency', currency: this.#code }, 'currency').toMarkers()
  }

  /**
   * With `minorUnits`, convert between the stored integer and the displayed
   * amount. Otherwise, use the amount directly.
   */
  scale(usingMinorUnits: boolean | undefined): NumberScale {
    return usingMinorUnits === true ? new MinorUnitScale(this) : new SameUnitScale()
  }

  /**
   * Convert minor units to an amount. For example, 120050 cents becomes 1200.5
   * USD.
   */
  toMajorUnits(minorUnits: number): number {
    return minorUnits / 10 ** this.fractionDigits()
  }

  /**
   * Convert the amount to whole minor units. For example, 1200.5 USD becomes
   * 120050 cents.
   */
  toMinorUnits(amount: number): number {
    return Math.round(amount * 10 ** this.fractionDigits())
  }
}
