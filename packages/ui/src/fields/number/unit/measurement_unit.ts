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

/**
 * Use `Intl.NumberFormat` to look up the localized label for a unit such as
 * `kilogram` or `kilometer-per-hour`.
 */
export class MeasurementUnit {
  #name: string

  private constructor(name: string) {
    this.#name = name
  }

  /** Return `undefined` for a missing or unsupported unit such as `kgs`. */
  static fromField(field: Extract<NumberField, { format: 'unit' }>): MeasurementUnit | undefined {
    if (field.unit === undefined) {
      return undefined
    }

    try {
      new Intl.NumberFormat(undefined, { style: 'unit', unit: field.unit })
    } catch (error) {
      if (error instanceof RangeError) {
        return undefined
      }
      throw error
    }

    return new MeasurementUnit(field.unit)
  }

  /** Use a short unit label, as in "2.4 kg". */
  toFormat(): Intl.NumberFormatOptions {
    return { style: 'unit', unit: this.#name, unitDisplay: 'short' }
  }

  /**
   * Place the unit label according to the locale. A label can span both sides of
   * the number, as in "km 88/saa" for kilometers per hour in Swahili.
   */
  marker(): NumberMarkers {
    return new FormatMarker(this.toFormat(), 'unit').toMarkers()
  }
}
