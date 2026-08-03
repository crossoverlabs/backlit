/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality, RefField } from '@backlit/contract'
import type { FieldBuilder, Nodeable, RefTargetInput } from '../../types.ts'
import { toRelationTarget } from './relation.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'

/**
 * Builds a ref field: a pointer from this record to one on another resource —
 * an order's customer, a product's category.
 */
export class RefFieldBuilder<Name extends string = string>
  implements Nodeable<RefField>, FieldBuilder<Name>
{
  /** The field's name, which is the key its value travels under. */
  #name: Name

  /** Which row view is pointed at, what to show of the record, and how to link to it. */
  #target: RefTargetInput

  /** The heading shown for this field. */
  #label: string | undefined

  /** The supporting line shown under the heading. */
  #description: string | undefined

  /** Whether this points at one record, or several. */
  #cardinality: Cardinality | undefined

  /**
   * Takes the field's name and what it points at.
   */
  constructor(name: Name, target: RefTargetInput) {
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
   * Sets whether this points at one record, or several.
   */
  useCardinality(cardinality: Cardinality) {
    this.#cardinality = cardinality
    return this
  }

  /**
   * Returns a copy carrying the same settings. The target is copied too, so
   * changing either field's target leaves the other alone.
   */
  clone(): RefFieldBuilder<Name> {
    const cloned = new RefFieldBuilder(this.#name, { ...this.#target })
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
      kind: 'ref',
      key: this.#name,
      label: this.#label ?? '',
      ...(this.#description !== undefined ? { description: this.#description } : {}),
      target: toRelationTarget(this.#target),
      ...(this.#cardinality !== undefined ? { cardinality: this.#cardinality } : {}),
    } satisfies RefField
  }
}
