/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { CalloutNode, Tone } from '@backlit/contract'

import { TO_NODE } from '../symbols.ts'
import type { Nodeable } from '../types.ts'

/**
 * Builds the callout node: a short notice sitting with the thing it is about.
 *
 * It holds no other nodes, so it converts to its node directly. The text is a
 * constructor argument because a notice with nothing to say is not one.
 */
export class CalloutBuilder implements Nodeable<CalloutNode> {
  /** What the notice says. */
  #text: string

  /** A line above the text. */
  #title: string | undefined

  /** How seriously to take it. */
  #tone: Tone | undefined

  /** Name of the icon to draw, looked up by the client. */
  #icon: string | undefined

  /**
   * Takes what the notice says.
   */
  constructor(text: string) {
    this.#text = text
  }

  /**
   * Sets the line above the text.
   */
  setTitle(title: string) {
    this.#title = title
    return this
  }

  /**
   * Sets how seriously to take the notice. The theme picks the colour, so this
   * is a meaning and never a colour.
   */
  setTone(tone: Tone) {
    this.#tone = tone
    return this
  }

  /**
   * Names the icon to draw. The client's registry decides what it looks like, so
   * this is a name and never an image.
   */
  setIcon(token: string) {
    this.#icon = token
    return this
  }

  /**
   * Builds the callout node. Everything optional is left off entirely when it
   * was never set.
   */
  [TO_NODE]() {
    return {
      kind: 'callout',
      text: this.#text,
      ...(this.#title !== undefined && { title: this.#title }),
      ...(this.#tone !== undefined && { tone: this.#tone }),
      ...(this.#icon !== undefined && { icon: this.#icon }),
    } satisfies CalloutNode
  }
}

/**
 * Defines a callout from what it says.
 */
export function callout(text: string) {
  return new CalloutBuilder(text)
}
