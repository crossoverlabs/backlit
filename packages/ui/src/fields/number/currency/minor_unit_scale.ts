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
 * The scale of money with `minorUnits`: the form holds a whole number of the
 * smallest unit, such as `120050` cents, and the input shows the amount, 1200.50.
 */
export class MinorUnitScale implements NumberScale {
  #currency: Currency

  constructor(currency: Currency) {
    this.#currency = currency
  }

  toShown(minorUnits: number | null): number | null {
    return minorUnits === null ? null : this.#currency.toAmount(minorUnits)
  }

  toValue(amount: number | null): number | null {
    return amount === null ? null : this.#currency.toMinorUnits(amount)
  }

  toLimit(minorUnits: number | undefined): number | undefined {
    return minorUnits === undefined ? undefined : this.#currency.toAmount(minorUnits)
  }
}
