/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TextField, TextFormats } from '@backlit/contract'
import type { FieldBuilder, Nodeable } from '../../types.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'

/**
 * Builds a text field: a value shown as text.
 */
export class TextFieldBuilder<Name extends string = string>
  implements Nodeable<TextField>, FieldBuilder<Name>
{
  /** The field's name, which is the key its value travels under. */
  #name: Name

  /** The heading shown for this field. */
  #label: string | undefined

  /** The supporting line shown under the heading. */
  #description: string | undefined

  /** How to present the text — as an email, a URL, and so on. */
  #format: TextFormats | undefined

  /** Which control to edit this field with. */
  #inputHint: NonNullable<TextField['inputHint']> | undefined

  /**
   * Takes the field's name.
   */
  constructor(name: Name) {
    this.#name = name
  }

  /**
   * The field's name, exposed under a symbol so a resource can find this field
   * by name without that name colliding with anything on the node.
   */
  get [FIELD_NAME](): Name {
    return this.#name
  }

  /**
   * Sets the heading shown for this field.
   */
  useLabel(text: string) {
    this.#label = text
    return this
  }

  /**
   * Sets the supporting line shown under the heading.
   */
  useDescription(text: string) {
    this.#description = text
    return this
  }

  /**
   * Sets how the text is presented.
   */
  useFormat(format: TextFormats) {
    this.#format = format
    return this
  }

  /**
   * Sets which control edits this field.
   */
  useInputHint(hint: NonNullable<TextField['inputHint']>) {
    this.#inputHint = hint
    return this
  }

  /**
   * Returns a copy carrying the same settings. The copy is independent, so
   * changing it leaves the original alone — which is what lets one field be
   * reused and then adjusted.
   */
  clone(): TextFieldBuilder<Name> {
    const cloned = new TextFieldBuilder(this.#name)
    cloned.#label = this.#label
    cloned.#description = this.#description
    cloned.#format = this.#format
    cloned.#inputHint = this.#inputHint
    return cloned
  }

  /**
   * Builds the field node. A field with no label gets an empty one, and anything
   * optional is left off entirely when it was never set.
   */
  [TO_NODE]() {
    return {
      kind: 'text',
      key: this.#name,
      label: this.#label ?? '',
      ...(this.#description !== undefined ? { description: this.#description } : {}),
      ...(this.#format !== undefined ? { format: this.#format } : {}),
      ...(this.#inputHint !== undefined ? { inputHint: this.#inputHint } : {}),
    } satisfies TextField
  }
}
