/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality, HasField } from '@backlit/contract'
import type { FieldBuilder, Nodeable, RelationTargetInput } from '../../types.ts'
import { toRelationTarget } from './relation.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'

/**
 * Builds a has field: the records on another resource that point back at this
 * one — a customer's orders, a category's products.
 */
export class HasFieldBuilder<Name extends string = string>
  implements Nodeable<HasField>, FieldBuilder<Name>
{
  /** The field's name, which is the key its value travels under. */
  #name: Name

  /** Which resource holds those records, what to show of them, and how to link. */
  #target: RelationTargetInput

  /** The heading shown for this field. */
  #label: string | undefined

  /** The supporting line shown under the heading. */
  #description: string | undefined

  /** Whether this covers one record, or several. */
  #cardinality: Cardinality | undefined

  /**
   * Takes the field's name and the resource whose records point back here.
   */
  constructor(name: Name, target: RelationTargetInput) {
    this.#name = name
    this.#target = target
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
   * Sets whether this covers one record, or several.
   */
  useCardinality(cardinality: Cardinality) {
    this.#cardinality = cardinality
    return this
  }

  /**
   * Returns a copy carrying the same settings. The target is copied too, so
   * changing either field's target leaves the other alone.
   */
  clone(): HasFieldBuilder<Name> {
    const cloned = new HasFieldBuilder(this.#name, { ...this.#target })
    cloned.#label = this.#label
    cloned.#description = this.#description
    cloned.#cardinality = this.#cardinality
    return cloned
  }

  /**
   * Builds the field node. A field with no label gets an empty one, and the
   * cardinality is left off entirely when it was never set.
   */
  [TO_NODE]() {
    return {
      kind: 'has',
      key: this.#name,
      label: this.#label ?? '',
      ...(this.#description !== undefined ? { description: this.#description } : {}),
      target: toRelationTarget(this.#target),
      ...(this.#cardinality !== undefined ? { cardinality: this.#cardinality } : {}),
    } satisfies HasField
  }
}
