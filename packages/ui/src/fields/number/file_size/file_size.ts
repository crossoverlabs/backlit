/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberFileSizeOptions } from '@usebacklit/protocol'

import { FractionDigits } from '../fraction_digits.ts'

/** The units of `Intl.NumberFormat` that a file size shows, from the smallest. */
const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte'] as const

/**
 * A size in bytes. It shows in the largest unit that keeps the number at 1
 * or more, by 1000, or by 1024 with `binary`, with 3 significant digits or
 * the fraction digits of `decimals`. `Intl.NumberFormat` gives the label of
 * the unit in the locale of the browser: "2.45 MB" in en, "318 ko" in fr.
 */
export class FileSize {
  #bytes: number
  #base: number
  #digits: Intl.NumberFormatOptions
  #decimals: number | undefined

  constructor(bytes: number, field: Pick<NumberFileSizeOptions, 'binary' | 'decimals'>) {
    this.#bytes = bytes
    this.#base = field.binary === true ? 1024 : 1000
    this.#decimals = field.decimals
    this.#digits = new FractionDigits(field.decimals).toFormat() ?? {
      maximumSignificantDigits: 3,
    }
  }

  /** The number in the unit that shows: 2,450,000 bytes is 2.45 megabytes. */
  toShown(): number {
    return this.#bytes / this.#base ** this.#power()
  }

  /** The options of `Intl.NumberFormat` that show `toShown()` with the short label of its unit. */
  toFormat(): Intl.NumberFormatOptions {
    return { style: 'unit', unit: UNITS[this.#power()], unitDisplay: 'short', ...this.#digits }
  }

  /**
   * The power of the base of the unit that shows. It is the largest unit
   * that keeps the number at 1 or more. When the rounded number reaches 1000,
   * it is the next unit: 999,999 bytes is "1 MB", not "1,000 kB".
   */
  #power(): number {
    const size = Math.abs(this.#bytes)
    const last = UNITS.length - 1
    let power = 0
    while (power < last && size >= this.#base ** (power + 1)) {
      power++
    }

    const shown = size / this.#base ** power
    const rounded =
      this.#decimals === undefined
        ? Number(shown.toPrecision(3))
        : Number(shown.toFixed(this.#decimals))

    return power < last && rounded >= 1000 ? power + 1 : power
  }
}
