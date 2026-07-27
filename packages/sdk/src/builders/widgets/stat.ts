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
 * Builds a `stat` node ([[0058]]): one pre-formatted figure with its label. The
 * title and the value are constructor arguments because a stat renders neither
 * without them — a naked number says nothing, and a label with nothing under it
 * is not a stat.
 *
 * It is `Nodeable` rather than `Resolveable`: a widget holds data and declares no
 * slot, so it converts and a walk stops at it ([[0055]]).
 */
export class StatWidgetBuilder implements Nodeable<StatWidget> {
  #title: string
  #value: string
  #icon?: string
  #tone?: Tone
  #description?: StatWidget['description']
  #points?: StatWidget['points']

  static create(title: string, value: string) {
    return new StatWidgetBuilder(title, value)
  }

  constructor(title: string, value: string) {
    this.#title = title
    this.#value = value
  }

  /** Names an icon by token; the client's registry decides how it looks ([[0052]]). */
  useIcon(token: string) {
    this.#icon = token
    return this
  }

  useTone(tone: Tone) {
    this.#tone = tone
    return this
  }

  /**
   * The line under the figure — typically what it is being compared against. The
   * icon travels with the text rather than beside it, so an icon with no text
   * cannot be authored.
   */
  useDescription(text: string, options: { icon?: string } = {}) {
    this.#description = { text, ...(options.icon !== undefined && { icon: options.icon }) }
    return this
  }

  /**
   * The figures behind the value, drawn as a sparkline. They travel as data, not
   * as a child node: a slot would make the stat a container and admit a zone
   * inside a figure ([[0055]], [[0056]]).
   */
  usePoints(values: number[], options: { label?: string } = {}) {
    this.#points = { values, ...(options.label !== undefined && { label: options.label }) }
    return this
  }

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
