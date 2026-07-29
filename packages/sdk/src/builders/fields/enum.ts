/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality, EnumField } from '@backlit/contract'
import type { FieldBuilder, Nodeable } from '../../types.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'

/**
 * Builds an enum field: a value drawn from a fixed set of options.
 */
export class EnumFieldBuilder<Name extends string = string>
  implements Nodeable<EnumField>, FieldBuilder<Name>
{
  /** The field's name, which is the key its value travels under. */
  #name: Name

  /** The options the value may take, each with its own label and meaning. */
  #options: EnumField['options']

  /** The heading shown for this field. */
  #label: string | undefined

  /** The supporting line shown under the heading. */
  #description: string | undefined

  /** How to show the value — as a badge, plain text, and so on. */
  #displayHint: NonNullable<EnumField['displayHint']> | undefined

  /** Which control to edit this field with. */
  #inputHint: NonNullable<EnumField['inputHint']> | undefined

  /** Whether one option may be chosen, or several. */
  #cardinality: Cardinality | undefined

  /**
   * Takes the field's name and the options it may take.
   */
  constructor(name: Name, options: EnumField['options']) {
    this.#name = name
    this.#options = options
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
   * Sets how the value is shown.
   */
  useDisplayHint(hint: NonNullable<EnumField['displayHint']>) {
    this.#displayHint = hint
    return this
  }

  /**
   * Sets which control edits this field.
   */
  useInputHint(hint: NonNullable<EnumField['inputHint']>) {
    this.#inputHint = hint
    return this
  }

  /**
   * Sets whether one option may be chosen, or several.
   */
  useCardinality(cardinality: Cardinality) {
    this.#cardinality = cardinality
    return this
  }

  /**
   * Returns a copy carrying the same settings. The options are copied too, so
   * changing either field's options leaves the other alone.
   */
  clone(): EnumFieldBuilder<Name> {
    const cloned = new EnumFieldBuilder(this.#name, [...this.#options])
    cloned.#label = this.#label
    cloned.#description = this.#description
    cloned.#displayHint = this.#displayHint
    cloned.#inputHint = this.#inputHint
    cloned.#cardinality = this.#cardinality
    return cloned
  }

  /**
   * Builds the field node. A field with no label gets an empty one, and anything
   * optional is left off entirely when it was never set.
   */
  [TO_NODE]() {
    return {
      kind: 'enum',
      key: this.#name,
      label: this.#label ?? '',
      ...(this.#description !== undefined ? { description: this.#description } : {}),
      options: this.#options,
      ...(this.#displayHint !== undefined ? { displayHint: this.#displayHint } : {}),
      ...(this.#inputHint !== undefined ? { inputHint: this.#inputHint } : {}),
      ...(this.#cardinality !== undefined ? { cardinality: this.#cardinality } : {}),
    } satisfies EnumField
  }
}
