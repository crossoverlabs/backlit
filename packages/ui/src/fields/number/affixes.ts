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
 * The free text that a field puts around a number: `prefix`, such as
 * "approx.", and `suffix`, such as "/ month". The input shows it next to the
 * fixed markers of the format, on its own side.
 */
export class Affixes {
  #prefix: string | undefined
  #suffix: string | undefined

  private constructor(prefix: string | undefined, suffix: string | undefined) {
    this.#prefix = prefix
    this.#suffix = suffix
  }

  /**
   * The free text of a field. A field with no text gives no text. A field of
   * each format has the options of a plain number, or a part of them, so it
   * reads them as `NumberPlainOptions`.
   */
  static fromField(field: NumberPlainOptions): Affixes {
    return new Affixes(field.prefix, field.suffix)
  }

  /**
   * Joins the free text with the markers of the format, with a space, on the
   * same side. The prefix goes before the marker before the value, and the
   * suffix goes after the marker after the value: the prefix "approx." and
   * the marker "$" give "approx. $", and the marker "€" and the suffix
   * "/ Monat" give "€ / Monat". A side with no text and no marker has no
   * marker.
   */
  around(markers: NumberMarkers): NumberMarkers {
    const prefix = [this.#prefix, markers.prefix].filter(
      (text) => text !== undefined && text !== ''
    )
    const suffix = [markers.suffix, this.#suffix].filter(
      (text) => text !== undefined && text !== ''
    )

    return {
      ...(prefix.length > 0 && { prefix: prefix.join(' ') }),
      ...(suffix.length > 0 && { suffix: suffix.join(' ') }),
    }
  }
}
