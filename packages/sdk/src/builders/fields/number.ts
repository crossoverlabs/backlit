/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberField, NumberFormats } from '@backlit/contract'
import type { FieldBuilderContract, Nodeable } from '../../types.ts'
import { FIELD_NAME, FIELD_VALUE, TO_NODE } from '../../symbols.ts'

/**
 * Builds a number field: a value shown as a number.
 */
export class NumberFieldBuilder<Name extends string = string>
  implements Nodeable<NumberField>, FieldBuilderContract<Name, number>
{
  /** The field's name, which is the key its value travels under. */
  #name: Name

  /*
   * Puts the kind's wire value on the instance type, so whatever reads this
   * field's value — a lookup pick, a form binding, a renderer — reads a
   * number. Never assigned, never read.
   */
  declare readonly [FIELD_VALUE]?: number

  /** The label this field is titled with. */
  #label: string | undefined

  /** The description shown with the label. */
  #description: string | undefined

  /** How to present the number — as currency, a percentage, and so on. */
  #format: NumberFormats | undefined

  /** How much each tick of the editing control moves the value. */
  #step: number | undefined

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
   * Sets how the number is presented.
   */
  setFormat(format: NumberFormats) {
    this.#format = format
    return this
  }

  /**
   * Sets how much each tick of the editing control moves the value.
   */
  setStep(step: number) {
    this.#step = step
    return this
  }

  /**
   * Returns a copy carrying the same settings. The copy is independent, so
   * changing it leaves the original alone — which is what lets one field be
   * reused and then adjusted.
   */
  clone(): NumberFieldBuilder<Name> {
    const cloned = new NumberFieldBuilder(this.#name)
    cloned.#label = this.#label
    cloned.#description = this.#description
    cloned.#format = this.#format
    cloned.#step = this.#step
    return cloned
  }

  /**
   * Builds the field node. A field with no label gets an empty one, and anything
   * optional is left off entirely when it was never set.
   */
  [TO_NODE]() {
    return {
      kind: 'number',
      name: this.#name,
      label: this.#label ?? '',
      ...(this.#description !== undefined ? { description: this.#description } : {}),
      ...(this.#format !== undefined ? { format: this.#format } : {}),
      ...(this.#step !== undefined ? { step: this.#step } : {}),
    } satisfies NumberField
  }
}
