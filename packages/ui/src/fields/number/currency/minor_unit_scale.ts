/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberScale } from '../number_scale.ts'
import type { Currency } from './currency.ts'

/**
 * Convert between a whole number of minor units in the form and the amount in
 * the input, such as 120050 cents and 1200.50 USD.
 */
export class MinorUnitScale implements NumberScale {
  #currency: Currency

  constructor(currency: Currency) {
    this.#currency = currency
  }

  toDisplayValue(minorUnits: number | null): number | null {
    return minorUnits === null ? null : this.#currency.toMajorUnits(minorUnits)
  }

  toFormValue(amount: number | null): number | null {
    return amount === null ? null : this.#currency.toMinorUnits(amount)
  }

  toInputLimit(minorUnits: number | undefined): number | undefined {
    return minorUnits === undefined ? undefined : this.#currency.toMajorUnits(minorUnits)
  }
}
