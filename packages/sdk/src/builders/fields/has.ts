/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality, HasField } from '@backlit/contract'

import { type LinkTarget } from '../link_target.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'
import type { FieldBuilderContract, Nodeable } from '../../types.ts'

/**
 * Builds a has field: records on another resource point back at this one — an
 * order's items, a post's comments. The declaration is the direction and the
 * display ([[0095]]), the same as a ref's.
 *
 * A set of records is never one input, so in a form a has only ever shows —
 * its input hint is a link or nothing, and there is no lookup to reserve.
 */
export class HasFieldBuilder<Name extends string = string>
  implements Nodeable<HasField>, FieldBuilderContract<Name>
{
  /** The field's name, which is the key its value travels under. */
  #name: Name

  /** The resource whose records point back — read for its types, held for what needs it later. */
  #of: () => unknown

  /** The key on each related record holding the text to display. */
  #displayKey: string

  /** Each entry shown as a link when set; as text otherwise. */
  #displayHint: LinkTarget | undefined

  /** In a form, the same choice: links when set, text otherwise. */
  #inputHint: LinkTarget | undefined

  /** The label this field is titled with. */
  #label: string | undefined

  /** The description shown with the label. */
  #description: string | undefined

  /** Whether one record points back, or several. */
  #cardinality: Cardinality | undefined

  /**
   * Takes the field's name and its declaration: the resource whose records
   * point back, the display key, and optionally how it shows.
   */
  constructor(
    name: Name,
    options: {
      of: () => unknown
      displayKey: string
      displayHint?: LinkTarget
      inputHint?: LinkTarget
    }
  ) {
    this.#name = name
    this.#of = options.of
    this.#displayKey = options.displayKey
    this.#displayHint = options.displayHint
    this.#inputHint = options.inputHint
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
   * Sets how each entry shows when read-only: as a link into the given view.
   * A view that wants a different link than the one declared adjusts a clone.
   */
  setDisplayHint(target: LinkTarget) {
    this.#displayHint = target
    return this
  }

  /**
   * Sets how each entry shows inside a form: as a link into the given view.
   */
  setInputHint(target: LinkTarget) {
    this.#inputHint = target
    return this
  }

  /**
   * Sets whether one record points back, or several.
   */
  setCardinality(cardinality: Cardinality) {
    this.#cardinality = cardinality
    return this
  }

  /**
   * Returns a copy carrying the same settings, so one declared field can be
   * reused and adjusted without the two affecting each other.
   */
  clone(): HasFieldBuilder<Name> {
    const cloned = new HasFieldBuilder(this.#name, {
      of: this.#of,
      displayKey: this.#displayKey,
      ...(this.#displayHint !== undefined ? { displayHint: this.#displayHint } : {}),
      ...(this.#inputHint !== undefined ? { inputHint: this.#inputHint } : {}),
    })
    cloned.#label = this.#label
    cloned.#description = this.#description
    cloned.#cardinality = this.#cardinality
    return cloned
  }

  /**
   * Builds the field node. A field with no label gets an empty one, and
   * anything never set is left off entirely.
   */
  [TO_NODE]() {
    return {
      kind: 'has',
      name: this.#name,
      label: this.#label ?? '',
      ...(this.#description !== undefined ? { description: this.#description } : {}),
      displayKey: this.#displayKey,
      ...(this.#displayHint !== undefined ? { displayHint: this.#displayHint[TO_NODE]() } : {}),
      ...(this.#inputHint !== undefined ? { inputHint: this.#inputHint[TO_NODE]() } : {}),
      ...(this.#cardinality !== undefined ? { cardinality: this.#cardinality } : {}),
    } satisfies HasField
  }
}
