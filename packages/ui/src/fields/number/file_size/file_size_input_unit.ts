/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberFileSizeInputUnit, NumberFileSizeOptions } from '@usebacklit/protocol'

import type { NumberMarkers } from '../affixes.ts'
import { FormatMarker } from '../format_marker.ts'
import type { NumberScale } from '../number_scale.ts'

/** Exponent for each file size unit. Use base 1000 in decimal mode and base 1024 in binary mode. */
const POWERS: Record<NumberFileSizeInputUnit, number> = {
  kilobyte: 1,
  megabyte: 2,
  gigabyte: 3,
  terabyte: 4,
}

/**
 * Convert the file size and its limits from bytes to the input unit.
 * For example, entering 25 MB stores 25,000,000 bytes by default or
 * 26,214,400 bytes in binary mode. The step is already in the input unit.
 */
export class FileSizeInputUnit implements NumberScale {
  #name: NumberFileSizeInputUnit
  #bytesPerInputUnit: number

  private constructor(name: NumberFileSizeInputUnit, isBinary: boolean | undefined) {
    this.#name = name
    this.#bytesPerInputUnit = (isBinary === true ? 1024 : 1000) ** POWERS[name]
  }

  /**
   * Default to megabytes if the server omits the unit. Return `undefined`
   * for an unsupported input unit, such as bytes.
   */
  static fromField(
    field: Pick<NumberFileSizeOptions, 'inputUnit' | 'binary'>
  ): FileSizeInputUnit | undefined {
    const name = field.inputUnit ?? 'megabyte'
    if (!Object.hasOwn(POWERS, name)) {
      return undefined
    }
    return new FileSizeInputUnit(name, field.binary)
  }

  /** The default input unit, `megabyte`, with the base of the field. */
  static fallback(field: Pick<NumberFileSizeOptions, 'binary'>): FileSizeInputUnit {
    return new FileSizeInputUnit('megabyte', field.binary)
  }

  /** Convert bytes to the input unit. */
  toDisplayValue(bytes: number | null): number | null {
    return bytes === null ? null : bytes / this.#bytesPerInputUnit
  }

  /** Round the edited size to the nearest byte. */
  toFormValue(inputValue: number | null): number | null {
    return inputValue === null ? null : Math.round(inputValue * this.#bytesPerInputUnit)
  }

  /** Convert a size limit from bytes to the input unit. */
  toInputLimit(bytes: number | undefined): number | undefined {
    return bytes === undefined ? undefined : bytes / this.#bytesPerInputUnit
  }

  /**
   * The short label of the unit, on the side where the locale puts it:
   * `{ suffix: 'MB' }` for `megabyte` in en.
   */
  marker(): NumberMarkers {
    return new FormatMarker(
      { style: 'unit', unit: this.#name, unitDisplay: 'short' },
      'unit'
    ).toMarkers()
  }
}
