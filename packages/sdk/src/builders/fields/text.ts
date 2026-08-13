/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TextField, TextFormats } from '@backlit/contract'

import { type LookupTarget } from '../lookup_target.ts'
import type { FieldBuilderContract, Nodeable } from '../../types.ts'
import { FIELD_NAME, FIELD_VALUE, TO_NODE } from '../../symbols.ts'

/**
 * Builds a text field: a value shown as text.
 */
export class TextFieldBuilder<Name extends string = string>
  implements Nodeable<TextField>, FieldBuilderContract<Name, string>
{
  /** The field's name, which is the key its value travels under. */
  #name: Name

  /*
   * Puts the kind's wire value on the instance type, so whatever reads this
   * field's value — a lookup pick, a form binding, a renderer — reads a
   * string. Never assigned, never read.
   */
  declare readonly [FIELD_VALUE]?: string

  /** The label this field is titled with. */
  #label: string | undefined

  /** The description shown with the label. */
  #description: string | undefined

  /** How to present the text — as an email, a URL, and so on. */
  #format: TextFormats | undefined

  /** Which control to edit this field with. */
  #inputHint: 'input' | 'textarea' | LookupTarget<string> | undefined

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
   * Sets the label this field is titled with.
   */
  setLabel(text: string) {
    this.#label = text
    return this
  }

  /**
   * Sets the description shown with the label.
   */
  setDescription(text: string) {
    this.#description = text
    return this
  }

  /**
   * Sets how the text is presented.
   */
  setFormat(format: TextFormats) {
    this.#format = format
    return this
  }

  /**
   * Sets which control edits this field. A lookup target means the input
   * offers records as the user types — and since a text field's value is a
   * string, only a target whose pick writes one is accepted; the claim is
   * held here rather than re-typing the builder.
   */
  setInputHint(hint: 'input' | 'textarea' | LookupTarget<string>) {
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
      name: this.#name,
      label: this.#label ?? '',
      ...(this.#description !== undefined ? { description: this.#description } : {}),
      ...(this.#format !== undefined ? { format: this.#format } : {}),
      ...(this.#inputHint !== undefined
        ? {
            inputHint:
              typeof this.#inputHint === 'string' ? this.#inputHint : this.#inputHint[TO_NODE](),
          }
        : {}),
    } satisfies TextField
  }
}
