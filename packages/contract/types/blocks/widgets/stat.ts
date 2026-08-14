/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from '../../tone.ts'

/**
 * A single figure with its label ([[0058]]) — the first widget kind. Like every
 * widget it is a block with no slots: it holds its own data, and nothing sits
 * inside it ([[0055]]).
 *
 * `value` is pre-formatted by the SDK side, which already resolved currency,
 * locale and rounding where the number was computed. A stat's value is routinely
 * something no format enum expresses (`$1.2M`, `3.2k`), and the trade is
 * accepted in [[0058]]: the renderer cannot re-locale the figure, and this is a
 * second formatting path beside `NumberField`'s `displayVariant`.
 *
 * The metadata is flat ([[0095]]). `points` still nests so a label with no
 * values cannot be written at all ([[0029]]), and it is data rather than a slot
 * on purpose — a slot would make the stat a container block ([[0055]]) and
 * admit a zone inside a figure ([[0056]]).
 */
export type StatWidget = {
  kind: 'stat'
  /** The label above the figure. */
  title: string
  /** An icon name resolved by the client's registry ([[0052]]), never a glyph. */
  titleIcon?: string
  value: string
  /** One tone for the whole widget; where the colour lands is the renderer's. */
  tone?: Tone
  /** A comparison line under the figure — "up 12% on last month". */
  description?: string
  /** An icon name beside the description. */
  descriptionIcon?: string
  points?: {
    values: number[]
    label?: string
  }
}
