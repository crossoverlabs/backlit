/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ReportDefect } from '../types/main.ts'

/**
 * Check for three letters before passing the currency code to
 * `Intl.NumberFormat`, which throws `RangeError` for malformed codes.
 */
const CURRENCY_CODE = /^[A-Za-z]{3}$/

/**
 * Validate a three-letter ISO currency code at runtime and report defects for
 * missing or malformed codes.
 */
export class CurrencyCode {
  #value: unknown

  constructor(value: unknown) {
    this.#value = value
  }

  /**
   * Return `true` when the value is a three-letter currency code. Otherwise
   * report a defect and return `false`.
   */
  validate(report: ReportDefect): boolean {
    if (this.#value === undefined) {
      report('missing currency code')
      return false
    }

    const isCurrencyCode = typeof this.#value === 'string' && CURRENCY_CODE.test(this.#value)
    if (!isCurrencyCode) {
      report(`expected a three-letter currency code, got ${this.#renderValue()}`)
      return false
    }

    return true
  }

  #renderValue(): string {
    if (
      typeof this.#value === 'number' ||
      typeof this.#value === 'bigint' ||
      typeof this.#value === 'symbol'
    ) {
      return String(this.#value)
    }

    try {
      return JSON.stringify(this.#value) ?? String(this.#value)
    } catch (error) {
      if (error instanceof TypeError) {
        return String(this.#value)
      }
      throw error
    }
  }
}
