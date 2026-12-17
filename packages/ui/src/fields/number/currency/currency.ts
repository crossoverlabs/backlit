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
const CURRENCY_CODE = /^[A-Za-z]{3}$/

/**
 * The currency of an amount of money, by its code of three letters. `Intl`
 * gives its fraction digits and its symbol in the locale of the browser.
 */
export class Currency {
  #code: string

  private constructor(code: string) {
    this.#code = code
  }

  /** The currency of a field, or `undefined` when the field has no code of three letters. */
  static fromField(field: Extract<NumberField, { format: 'currency' }>): Currency | undefined {
    if (field.currency === undefined || !CURRENCY_CODE.test(field.currency)) {
      return undefined
    }
    return new Currency(field.currency)
  }

  /** The code of three letters, such as `USD`. */
  get code(): string {
    return this.#code
  }

  /** The fraction digits of the currency: 2 for USD, 0 for JPY and 3 for KWD. */
  fractionDigits(): number {
    return (
      new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: this.#code,
      }).resolvedOptions().maximumFractionDigits ?? 2
    )
  }

  /**
   * The symbol of the currency in the locale, on the side where the locale
   * puts it: `{ prefix: '$' }` for USD in en-US, and `{ suffix: '€' }` for EUR
   * in de-DE. A code that `Intl` does not know gives the code, such as "USX".
   */
  marker(): NumberMarkers {
    return new FormatMarker({ style: 'currency', currency: this.#code }, 'currency').toMarkers()
  }

  /**
   * The scale between the stored value and the amount. With `minorUnits`,
   * the value is a whole number of the smallest unit, and the amount is
   * 120050 USD cents as 1200.5. Without it, the value is the amount.
   */
  scale(minorUnits: boolean | undefined): NumberScale {
    return minorUnits === true ? new MinorUnitScale(this) : new SameUnitScale()
  }

  /** A whole number of the smallest unit as an amount: 120050 USD cents is 1200.5. */
  toAmount(minorUnits: number): number {
    return minorUnits / 10 ** this.fractionDigits()
  }

  /** An amount as a whole number of the smallest unit: 1200.5 USD is 120050 cents. */
  toMinorUnits(amount: number): number {
    return Math.round(amount * 10 ** this.fractionDigits())
  }
}
