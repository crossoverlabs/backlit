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
 * The unit of a measurement, as `Intl.NumberFormat` names it, such as
 * `kilogram` or `kilometer-per-hour`. `Intl` gives its short label in the
 * locale of the browser.
 */
export class MeasurementUnit {
  #name: string

  private constructor(name: string) {
    this.#name = name
  }

  /**
   * The unit of a field, or `undefined` when the field has no unit, or a name
   * that `Intl.NumberFormat` does not know, such as `kgs`.
   */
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

  /**
   * The options of `Intl.NumberFormat` that show a number with the short form
   * of the unit: 2.4 `kilogram` shows as "2.4 kg".
   */
  toFormat(): Intl.NumberFormatOptions {
    return { style: 'unit', unit: this.#name, unitDisplay: 'short' }
  }

  /**
   * The short label of the unit, on the side where the locale puts it:
   * `{ suffix: 'kg' }` for `kilogram` in en-US. A locale can split the label
   * around the number: `kilometer-per-hour` in Swahili gives
   * `{ prefix: 'km', suffix: '/saa' }`, for "km 88/saa".
   */
  marker(): { prefix?: string; suffix?: string } {
    const parts = new Intl.NumberFormat(undefined, this.toFormat()).formatToParts(1)
    const numberIndex = parts.findIndex((part) => part.type === 'integer')
    const prefix = parts
      .slice(0, numberIndex)
      .filter((part) => part.type === 'unit')
      .map((part) => part.value)
      .join('')
    const suffix = parts
      .slice(numberIndex + 1)
      .filter((part) => part.type === 'unit')
      .map((part) => part.value)
      .join('')

    return {
      ...(prefix !== '' && { prefix }),
      ...(suffix !== '' && { suffix }),
    }
  }
}
