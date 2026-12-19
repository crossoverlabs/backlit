/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberMarkers } from './affixes.ts'

/**
 * Find the currency symbol or unit label in a localized number so the
 * input can display it outside the editable text.
 */
export class FormatMarker {
  #format: Intl.NumberFormatOptions
  #markerType: 'currency' | 'unit' | 'percentSign'

  /**
   * Use `markerType` to select currency, unit, or percent sign parts from
   * `formatToParts`.
   */
  constructor(format: Intl.NumberFormatOptions, markerType: 'currency' | 'unit' | 'percentSign') {
    this.#format = format
    this.#markerType = markerType
  }

  /**
   * Keep labels on the side where the locale places them. Some locales
   * split a unit across both sides. For kilometers per hour in Swahili,
   * the prefix is "km" and the suffix is "/saa".
   */
  toMarkers(): NumberMarkers {
    const parts = new Intl.NumberFormat(undefined, this.#format).formatToParts(1)
    const numberIndex = parts.findIndex((part) => part.type === 'integer')
    const prefix = parts
      .slice(0, numberIndex)
      .filter((part) => part.type === this.#markerType)
      .map((part) => part.value)
      .join('')
    const suffix = parts
      .slice(numberIndex + 1)
      .filter((part) => part.type === this.#markerType)
      .map((part) => part.value)
      .join('')

    return {
      ...(prefix !== '' && { prefix }),
      ...(suffix !== '' && { suffix }),
    }
  }
}
