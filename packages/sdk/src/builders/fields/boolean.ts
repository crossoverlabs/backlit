/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BooleanField } from '@backlit/contract'
import type { FieldBuilderContract, Nodeable } from '../../types.ts'
import { FIELD_NAME, FIELD_VALUE, TO_NODE } from '../../symbols.ts'

/**
 * Builds a boolean field: a value that is either true or false.
 */
export class BooleanFieldBuilder<Name extends string = string>
  implements Nodeable<BooleanField>, FieldBuilderContract<Name, boolean>
{
  /** The field's name, which is the key its value travels under. */
  #name: Name

  /*
   * Puts the kind's wire value on the instance type, so whatever reads this
   * field's value — a lookup pick, a form binding, a renderer — reads a
   * boolean. Never assigned, never read.
   */
  declare readonly [FIELD_VALUE]?: boolean

  /** The label this field is titled with. */
  #label: string | undefined

  /** The description shown with the label. */
  #description: string | undefined

  /** How to show the value — as a tick, a badge, and so on. */
  #displayHint: NonNullable<BooleanField['displayHint']> | undefined

  /** Which control to edit this field with. */
  #inputHint: NonNullable<BooleanField['inputHint']> | undefined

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
   * Sets how the value is shown.
   */
  setDisplayHint(hint: NonNullable<BooleanField['displayHint']>) {
    this.#displayHint = hint
    return this
  }

  /**
   * Sets which control edits this field.
   */
  setInputHint(hint: NonNullable<BooleanField['inputHint']>) {
    this.#inputHint = hint
    return this
  }

  /**
   * Returns a copy carrying the same settings. The copy is independent, so
   * changing it leaves the original alone — which is what lets one field be
   * reused and then adjusted.
   */
  clone(): BooleanFieldBuilder<Name> {
    const cloned = new BooleanFieldBuilder(this.#name)
    cloned.#label = this.#label
    cloned.#description = this.#description
    cloned.#displayHint = this.#displayHint
    cloned.#inputHint = this.#inputHint
    return cloned
  }

  /**
   * Builds the field node. A field with no label gets an empty one, and anything
   * optional is left off entirely when it was never set.
   */
  [TO_NODE]() {
    return {
      kind: 'boolean',
      name: this.#name,
      label: this.#label ?? '',
      ...(this.#description !== undefined ? { description: this.#description } : {}),
      ...(this.#displayHint !== undefined ? { displayHint: this.#displayHint } : {}),
      ...(this.#inputHint !== undefined ? { inputHint: this.#inputHint } : {}),
    } satisfies BooleanField
  }
}
