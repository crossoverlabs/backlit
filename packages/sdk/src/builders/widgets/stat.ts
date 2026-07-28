/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StatWidget, Tone } from '@backlit/contract'

import { TO_NODE } from '../../symbols.ts'
import type { Nodeable } from '../../types.ts'

/**
 * Builds the stat node: a single figure with a label above it.
 *
 * The value arrives already formatted. Currency, locale and rounding are decided
 * where the data is fetched, since that is where they are known, and the stat
 * carries the finished string.
 *
 * A stat has no slots, so it converts to its node directly and nothing can be
 * put inside it. The label and the value are constructor arguments because a
 * stat renders as neither without both.
 */
export class StatWidgetBuilder implements Nodeable<StatWidget> {
  /** The label above the figure. */
  #title: string

  /** The figure itself, already formatted for display. */
  #value: string

  /** Name of the icon to draw, looked up by the client. */
  #icon?: string

  /** The meaning to read into the figure — good, bad, neutral. */
  #tone?: Tone

  /** The line under the figure, with an icon of its own. */
  #description?: StatWidget['description']

  /** The numbers behind the figure, drawn as a sparkline. */
  #points?: StatWidget['points']

  /**
   * Takes the label and the formatted figure.
   */
  constructor(title: string, value: string) {
    this.#title = title
    this.#value = value
  }

  /**
   * Names the icon to draw. The client's registry decides what it looks like, so
   * this is a name and never an image.
   */
  useIcon(token: string) {
    this.#icon = token
    return this
  }

  /**
   * Sets the meaning to read into the figure. The theme picks the colour, so a
   * tone is a meaning and never a colour.
   */
  useTone(tone: Tone) {
    this.#tone = tone
    return this
  }

  /**
   * Sets the line under the figure, usually what it is being compared against.
   * The icon is part of the text rather than a separate argument, so an icon
   * with no text cannot be written.
   */
  useDescription(text: string, options: { icon?: string } = {}) {
    this.#description = { text, ...(options.icon !== undefined && { icon: options.icon }) }
    return this
  }

  /**
   * Sets the numbers behind the figure, drawn as a sparkline. They travel as
   * data rather than as child nodes, which is what keeps a stat from holding
   * anything inside it.
   */
  usePoints(values: number[], options: { label?: string } = {}) {
    this.#points = { values, ...(options.label !== undefined && { label: options.label }) }
    return this
  }

  /**
   * Builds the stat node. Everything optional is left off entirely when it was
   * never set.
   */
  [TO_NODE]() {
    return {
      kind: 'stat',
      title: this.#title,
      value: this.#value,
      ...(this.#icon !== undefined && { icon: this.#icon }),
      ...(this.#tone !== undefined && { tone: this.#tone }),
      ...(this.#description !== undefined && { description: this.#description }),
      ...(this.#points !== undefined && { points: this.#points }),
    } satisfies StatWidget
  }
}
