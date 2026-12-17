/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberPlainOptions } from '@usebacklit/protocol'

/** The fixed text that an input shows before and after the value. */
export type NumberMarkers = { prefix?: string; suffix?: string }

/**
 * Combine field text such as "approx." and "/ month" with the currency
 * symbol or unit label supplied by the format.
 */
export class Affixes {
  #prefix: string | undefined
  #suffix: string | undefined

  private constructor(prefix: string | undefined, suffix: string | undefined) {
    this.#prefix = prefix
    this.#suffix = suffix
  }

  /**
   * Read the optional prefix and suffix shared by number formats.
   */
  static fromField(field: NumberPlainOptions): Affixes {
    return new Affixes(field.prefix, field.suffix)
  }

  /**
   * Keep the format marker next to the number. Place the prefix before a
   * leading marker ("approx. $") and the suffix after a trailing marker
   * ("€ / Monat"). Omit empty parts and separate the rest with spaces.
   */
  wrapMarkers(markers: NumberMarkers): NumberMarkers {
    const prefixParts = [this.#prefix, markers.prefix].filter(
      (text) => text !== undefined && text !== ''
    )
    const suffixParts = [markers.suffix, this.#suffix].filter(
      (text) => text !== undefined && text !== ''
    )

    return {
      ...(prefixParts.length > 0 && { prefix: prefixParts.join(' ') }),
      ...(suffixParts.length > 0 && { suffix: suffixParts.join(' ') }),
    }
  }
}
