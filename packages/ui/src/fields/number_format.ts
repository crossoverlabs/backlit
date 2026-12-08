/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberField } from '@usebacklit/protocol'

/**
 * The form of an ISO 4217 currency code: three letters. `Intl.NumberFormat`
 * throws a `RangeError` for a code of any other form.
 */
const CURRENCY_CODE = /^[A-Za-z]{3}$/

/**
 * Fixes both fraction digits of `Intl.NumberFormat` at `decimals`, when the
 * field sets it: with `2`, 1.5 shows as "1.50", and the input rounds a typed
 * value to 2 digits. With no `decimals`, it gives `undefined`, and each
 * format picks its own default.
 */
export function decimalsFormat(field: NumberField): Intl.NumberFormatOptions | undefined {
  if (field.decimals === undefined) {
    return undefined
  }

  return {
    minimumFractionDigits: field.decimals,
    maximumFractionDigits: field.decimals,
  }
}

/**
 * The currency of a money field, when it is a code of three letters. Money
 * with no such code gives `undefined`.
 */
export function fieldCurrency(field: NumberField): string | undefined {
  if (field.currency === undefined) {
    return undefined
  }
  return CURRENCY_CODE.test(field.currency) ? field.currency : undefined
}

/**
 * The fraction digits of a currency in `Intl.NumberFormat`: 2 for USD, 0 for
 * JPY and 3 for KWD. A code that `Intl` does not know gives 2.
 */
export function currencyFractionDigits(currency: string): number {
  return (
    new Intl.NumberFormat(undefined, { style: 'currency', currency }).resolvedOptions()
      .maximumFractionDigits ?? 2
  )
}

/**
 * Scales money that is stored as a whole number of the smallest unit of its
 * currency, such as cents, to the amount, and back. The scale is the
 * fraction digits of the currency in `Intl.NumberFormat`: 120050 USD cents is
 * 1200.50, 15800 JPY is 15800, and 3500 KWD fils is 3.5.
 */
export class MinorUnitScale {
  #factor: number

  constructor(currency: string) {
    this.#factor = 10 ** currencyFractionDigits(currency)
  }

  /** The stored value as the amount that the input shows: 120050 is 1200.5. */
  toShown(minorUnits: number): number {
    return minorUnits / this.#factor
  }

  /** The amount that the person typed as a whole number of the smallest unit: 1200.5 is 120050. */
  toValue(amount: number): number {
    return Math.round(amount * this.#factor)
  }

  /** A limit of the field, in the unit of the value, as an amount: `max: 100000` is 1000. */
  toLimit(minorUnits: number): number {
    return minorUnits / this.#factor
  }
}
