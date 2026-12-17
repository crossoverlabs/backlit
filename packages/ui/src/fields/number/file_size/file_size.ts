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

/** File size units supported by `Intl.NumberFormat`, smallest first. */
const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte'] as const

/**
 * Scale bytes by powers of 1000 or, in binary mode, 1024. Use at most three
 * significant digits unless the field specifies a fixed decimal count.
 */
export class FileSize {
  #bytes: number
  #base: number
  #precisionOptions: Intl.NumberFormatOptions
  #decimals: number | undefined

  constructor(bytes: number, field: Pick<NumberFileSizeOptions, 'binary' | 'decimals'>) {
    this.#bytes = bytes
    this.#base = field.binary === true ? 1024 : 1000
    this.#decimals = field.decimals
    this.#precisionOptions = new FractionDigits(field.decimals).toFormat({
      maximumSignificantDigits: 3,
    })
  }

  /** Convert bytes to the display unit. For example, 2,450,000 bytes becomes 2.45 MB. */
  toScaledSize(): number {
    return this.#bytes / this.#base ** this.#getUnitIndex()
  }

  /** Format the scaled size with a short, localized unit label. */
  toFormat(): Intl.NumberFormatOptions {
    return {
      style: 'unit',
      unit: UNITS[this.#getUnitIndex()],
      unitDisplay: 'short',
      ...this.#precisionOptions,
    }
  }

  /**
   * Pick the largest unit that keeps the absolute value at least 1, or
   * use bytes for smaller sizes. Advance one unit if rounding produces
   * 1000 or more. For example, 999,999 bytes displays as 1 MB.
   */
  #getUnitIndex(): number {
    const absoluteBytes = Math.abs(this.#bytes)
    const lastUnitIndex = UNITS.length - 1
    let unitIndex = 0
    while (unitIndex < lastUnitIndex && absoluteBytes >= this.#base ** (unitIndex + 1)) {
      unitIndex++
    }

    const scaledSize = absoluteBytes / this.#base ** unitIndex
    const rounded =
      this.#decimals === undefined
        ? Number(scaledSize.toPrecision(3))
        : Number(scaledSize.toFixed(this.#decimals))

    return unitIndex < lastUnitIndex && rounded >= 1000 ? unitIndex + 1 : unitIndex
  }
}
