/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, GroupField } from '@backlit/contract'
import type { FieldBuilderContract, Nodeable } from '../../types.ts'
import { FIELD_NAME, TO_NODE } from '../../symbols.ts'

/**
 * Builds a group field: several fields that are one property of the record.
 *
 * An address spread over five columns is one `Address`, and saying so is what
 * lets it be shown as one thing. Grouping is decided here, where a screen is
 * composed, rather than on the resource — the same columns are five separate
 * ones in a table and one property on a record page.
 *
 * The fields are a constructor argument because a group with nothing in it says
 * nothing.
 */
export class GroupFieldBuilder<Name extends string = string>
  implements Nodeable<GroupField>, FieldBuilderContract<Name>
{
  /** The group's name, which is the key its assembled value travels under. */
  #name: Name

  /** The label this field is titled with. */
  #label: string | undefined

  /** The description shown with the label. */
  #description: string | undefined

  /** The fields that make up this one property, in the order they are drawn. */
  #fields: Nodeable<Field>[]

  /**
   * Takes the group's name and the fields it is made of.
   */
  constructor(name: Name, fields: Nodeable<Field>[]) {
    this.#name = name
    this.#fields = fields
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
   * Returns a copy carrying the same settings. The list of fields is copied too,
   * so adding to either group leaves the other alone; the field builders in it
   * are shared, which is the same sharing any two blocks using one field have.
   */
  clone(): GroupFieldBuilder<Name> {
    const cloned = new GroupFieldBuilder(this.#name, [...this.#fields])
    cloned.#label = this.#label
    cloned.#description = this.#description
    return cloned
  }

  /**
   * Builds the field node, building each of its fields in turn. A field with no
   * label gets an empty one, and anything optional is left off entirely when it
   * was never set.
   */
  [TO_NODE]() {
    return {
      kind: 'group',
      name: this.#name,
      label: this.#label ?? '',
      ...(this.#description !== undefined ? { description: this.#description } : {}),
      fields: this.#fields.map((field) => field[TO_NODE]()),
    } satisfies GroupField
  }
}
