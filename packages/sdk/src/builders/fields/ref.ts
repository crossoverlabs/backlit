/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality, RefField } from '@backlit/contract'

import { type LinkTarget } from '../link_target.ts'
import { type LookupTarget } from '../lookup_target.ts'
import { FIELD_NAME, FIELD_VALUE, TO_NODE } from '../../symbols.ts'
import type { CardinalityValue, FieldBuilderContract, Nodeable } from '../../types.ts'

/**
 * Builds a ref field: this record points at one on another resource — an
 * order's customer, a product's category. The declaration is the direction
 * and the display ([[0095]]): where it points, and which key on the related
 * record holds the text to show. What a context does with the relationship
 * rides the hints.
 *
 * `Value` is what this field puts on the wire, absorbed from its lookup
 * target when one is set — a ref's value is whatever its pick writes, so the
 * kind cannot fix it the way text or number do. `Card` wraps it: a ref at
 * many submits an array of what its pick builds. A ref with no lookup
 * declares nothing — `never` — and is checked by name alone.
 */
export class RefFieldBuilder<
  Name extends string = string,
  Value = never,
  Card extends Cardinality = 'one',
>
  implements Nodeable<RefField>, FieldBuilderContract<Name, CardinalityValue<Value, Card>>
{
  /** The field's name, which is the key its value travels under. */
  #name: Name

  /*
   * Puts the claim on the instance type, cardinality applied, so whatever
   * reads this field's value reads what its pick writes. Never assigned,
   * never read.
   */
  declare readonly [FIELD_VALUE]?: CardinalityValue<Value, Card>

  /** The resource this points at — read for its types, held for what needs it later. */
  #to: () => unknown

  /** The key on the related record holding the text to display. */
  #displayKey: string

  /** Shown as a link when set; as text otherwise. */
  #displayHint: LinkTarget | undefined

  /** Edited through a picker over this lookup, when set. */
  #inputHint: LookupTarget | undefined

  /** The label this field is titled with. */
  #label: string | undefined

  /** The description shown with the label. */
  #description: string | undefined

  /** Whether this points at one record, or several. */
  #cardinality: Cardinality | undefined

  /**
   * Takes the field's name and its declaration: the resource it points at,
   * the display key, and optionally how it shows.
   */
  constructor(
    name: Name,
    options: { to: () => unknown; displayKey: string; displayHint?: LinkTarget }
  ) {
    this.#name = name
    this.#to = options.to
    this.#displayKey = options.displayKey
    this.#displayHint = options.displayHint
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
   * Sets how the value shows when read-only: as a link into the given view.
   * A view that wants a different link than the one declared adjusts a clone.
   */
  setDisplayHint(target: LinkTarget) {
    this.#displayHint = target
    return this
  }

  /**
   * Sets how the value is edited: through a picker over the given lookup. The
   * target's claim — what its pick writes — becomes this field's claimed
   * value, which is what the form's binding holds against the action's input.
   */
  setInputHint<TargetValue>(
    target: LookupTarget<TargetValue>
  ): RefFieldBuilder<Name, TargetValue, Card> {
    this.#inputHint = target
    return this as unknown as RefFieldBuilder<Name, TargetValue, Card>
  }

  /**
   * Sets whether this points at one record, or several. Several wraps the
   * claimed value in an array — a ref at many submits a list of what its
   * pick writes.
   */
  setCardinality<Chosen extends Cardinality>(
    cardinality: Chosen
  ): RefFieldBuilder<Name, Value, Chosen> {
    this.#cardinality = cardinality
    return this as unknown as RefFieldBuilder<Name, Value, Chosen>
  }

  /**
   * Returns a copy carrying the same settings, so one declared field can be
   * reused and adjusted without the two affecting each other.
   */
  clone(): RefFieldBuilder<Name, Value, Card> {
    const cloned = new RefFieldBuilder(this.#name, {
      to: this.#to,
      displayKey: this.#displayKey,
      ...(this.#displayHint !== undefined ? { displayHint: this.#displayHint } : {}),
    }) as RefFieldBuilder<Name, Value, Card>
    cloned.#label = this.#label
    cloned.#description = this.#description
    cloned.#inputHint = this.#inputHint
    cloned.#cardinality = this.#cardinality
    return cloned
  }

  /**
   * Builds the field node. A field with no label gets an empty one, and
   * anything never set is left off entirely.
   */
  [TO_NODE]() {
    return {
      kind: 'ref',
      name: this.#name,
      label: this.#label ?? '',
      ...(this.#description !== undefined ? { description: this.#description } : {}),
      displayKey: this.#displayKey,
      ...(this.#displayHint !== undefined ? { displayHint: this.#displayHint[TO_NODE]() } : {}),
      ...(this.#inputHint !== undefined ? { inputHint: this.#inputHint[TO_NODE]() } : {}),
      ...(this.#cardinality !== undefined ? { cardinality: this.#cardinality } : {}),
    } satisfies RefField
  }
}
