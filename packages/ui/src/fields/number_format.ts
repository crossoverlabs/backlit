/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberField } from '@usebacklit/protocol'
import type { DefectReporter } from '@usebacklit/ui-core'

/**
 * The form of an ISO 4217 currency code: three letters. `Intl.NumberFormat`
 * throws a `RangeError` for a code of any other form.
 */
const CURRENCY_CODE = /^[A-Za-z]{3}$/

/**
 * Maps the options of a number field to the options of `Intl.NumberFormat`.
 * The summary, the detail and the input of a number use it, so a number
 * shows and edits in the same way. `decimals` fixes the fraction digits: with
 * `2`, 1.5 shows as "1.50", and the input rounds a typed value to 2 digits.
 * Each format adds its options here.
 *
 * `integer` shows no fraction digits, and ignores `decimals`: 3.7 shows as
 * "4". The input then takes only whole numbers.
 *
 * `identifier` shows no group separators and no fraction digits, and ignores
 * `decimals`. The input then takes only whole numbers, such as 104213.
 *
 * `percent` shows the ratio with the sign of the locale: 0.0342 shows as
 * "3.4%". With no `decimals`, it shows at most 1 fraction digit.
 *
 * `currency` shows the symbol of the locale, and the fraction digits of the
 * currency: 1200 USD shows as "$1,200.00", and 15800 JPY as "¥15,800".
 */
export function numberFormatOptions(field: NumberField): Intl.NumberFormatOptions {
  if (field.format === 'integer') {
    return { maximumFractionDigits: 0 }
  }

  if (field.format === 'identifier') {
    return { useGrouping: false, maximumFractionDigits: 0 }
  }

  const fractionDigits = numberFractionDigits(field)
  const currency = fieldCurrency(field)

  if (field.format === 'percent') {
    return { style: 'percent', ...(fractionDigits ?? { maximumFractionDigits: 1 }) }
  }

  if (currency !== undefined) {
    return { style: 'currency', currency, ...fractionDigits }
  }

  return fractionDigits ?? {}
}

/**
 * Maps the options of a number field to the options of `Intl.NumberFormat`
 * for its input. A percentage edits in percent units with a fixed "%" after
 * the value, so its input formats a plain number. Money edits as a plain
 * number, with the symbol as a fixed marker beside it, and with the fraction
 * digits of the currency: a typed 1.234 USD gives 1.23. Each other format
 * edits as it shows.
 */
export function numberInputFormatOptions(field: NumberField): Intl.NumberFormatOptions {
  if (field.format === 'percent') {
    return numberFractionDigits(field) ?? {}
  }

  if (field.format === 'currency') {
    const currency = fieldCurrency(field)
    const digits =
      field.decimals ?? (currency === undefined ? undefined : currencyFractionDigits(currency))
    return digits === undefined
      ? {}
      : { minimumFractionDigits: digits, maximumFractionDigits: digits }
  }

  return numberFormatOptions(field)
}

/** Fixes both fraction digits at `decimals`, when the field sets it. */
function numberFractionDigits(field: NumberField): Intl.NumberFormatOptions | undefined {
  if (field.decimals === undefined) {
    return undefined
  }

  return {
    minimumFractionDigits: field.decimals,
    maximumFractionDigits: field.decimals,
  }
}

/**
 * The currency of a money field, when it is a code of three letters. A field
 * of another format, or money with no such code, gives `undefined`.
 */
export function fieldCurrency(field: NumberField): string | undefined {
  if (field.format !== 'currency' || field.currency === undefined) {
    return undefined
  }
  return CURRENCY_CODE.test(field.currency) ? field.currency : undefined
}

/**
 * The fraction digits of a currency in `Intl.NumberFormat`: 2 for USD, 0 for
 * JPY and 3 for KWD. A code that `Intl` does not know gives 2.
 */
function currencyFractionDigits(currency: string): number {
  return (
    new Intl.NumberFormat(undefined, { style: 'currency', currency }).resolvedOptions()
      .maximumFractionDigits ?? 2
  )
}

/**
 * The symbol of a currency in the locale, on the side where the locale puts
 * it: `{ prefix: '$' }` for USD in en-US, and `{ suffix: '€' }` for EUR in
 * de-DE. A code that `Intl` does not know gives the code, such as "USX".
 */
export function currencyAffix(currency: string): { prefix?: string; suffix?: string } {
  const parts = new Intl.NumberFormat(undefined, { style: 'currency', currency }).formatToParts(1)
  const symbol = parts.find((part) => part.type === 'currency')?.value ?? currency
  const symbolIndex = parts.findIndex((part) => part.type === 'currency')
  const numberIndex = parts.findIndex((part) => part.type === 'integer')

  return symbolIndex < numberIndex ? { prefix: symbol } : { suffix: symbol }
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

/**
 * The number that a role that shows a value draws, or `null` for "—". A value
 * that is not a number draws "—". Money with no currency of three letters
 * draws "—", and reports a defect. Money in minor units draws the amount.
 */
export function numberToShow(
  field: NumberField,
  value: unknown,
  onDefect: DefectReporter
): number | null {
  if (typeof value !== 'number') {
    return null
  }

  if (field.format !== 'currency') {
    return value
  }

  const currency = fieldCurrency(field)
  if (currency === undefined) {
    onDefect({
      message: `money in field "${field.name}" has no currency code of three letters; showing "—".`,
    })
    return null
  }

  return field.minorUnits === true ? new MinorUnitScale(currency).toShown(value) : value
}
