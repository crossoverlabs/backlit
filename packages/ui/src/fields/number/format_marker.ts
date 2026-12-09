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
 * The marker of an `Intl.NumberFormat` format: the label that the locale
 * puts next to the number, such as "$" for a currency or "kg" for a unit.
 * The input of a format shows it as fixed text, on the side where the locale
 * puts it.
 */
export class FormatMarker {
  #format: Intl.NumberFormatOptions
  #part: 'currency' | 'unit'

  /**
   * `format` gives the options of `Intl.NumberFormat`, and `part` gives the
   * type of the part of `formatToParts` that is the label.
   */
  constructor(format: Intl.NumberFormatOptions, part: 'currency' | 'unit') {
    this.#format = format
    this.#part = part
  }

  /**
   * The label before the number is the prefix, and the label after it is the
   * suffix: `{ prefix: '$' }` for USD in en-US, and `{ suffix: '€' }` for EUR
   * in de-DE. A locale can split the label around the number:
   * `kilometer-per-hour` in Swahili gives `{ prefix: 'km', suffix: '/saa' }`,
   * for "km 88/saa".
   */
  toMarkers(): NumberMarkers {
    const parts = new Intl.NumberFormat(undefined, this.#format).formatToParts(1)
    const numberIndex = parts.findIndex((part) => part.type === 'integer')
    const prefix = parts
      .slice(0, numberIndex)
      .filter((part) => part.type === this.#part)
      .map((part) => part.value)
      .join('')
    const suffix = parts
      .slice(numberIndex + 1)
      .filter((part) => part.type === this.#part)
      .map((part) => part.value)
      .join('')

    return {
      ...(prefix !== '' && { prefix }),
      ...(suffix !== '' && { suffix }),
    }
  }
}
