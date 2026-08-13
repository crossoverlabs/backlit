/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { DateField, DateFormats } from '@backlit/contract'
import type { FieldBuilderContract, Nodeable } from '../../types.ts'
import { FIELD_NAME, FIELD_VALUE, TO_NODE } from '../../symbols.ts'

/**
 * Builds a date field: a point in time, sent as an ISO string.
 */
export class DateFieldBuilder<Name extends string = string>
  implements Nodeable<DateField>, FieldBuilderContract<Name, string>
{
  /** The field's name, which is the key its value travels under. */
  #name: Name

  /*
   * Puts the kind's wire value on the instance type, so whatever reads this
   * field's value — a lookup pick, a form binding, a renderer — reads the
   * ISO string. Never assigned, never read.
   */
  declare readonly [FIELD_VALUE]?: string

  /** The label this field is titled with. */
  #label: string | undefined

  /** The description shown with the label. */
  #description: string | undefined

  /** How much of the date to show, and how much detail. */
  #format: DateFormats | undefined

  /** Which control to edit this field with. */
  #inputHint: NonNullable<DateField['inputHint']> | undefined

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
   * Sets how much of the date is shown.
   */
  setFormat(format: DateFormats) {
    this.#format = format
    return this
  }

  /**
   * Sets which control edits this field.
   */
  setInputHint(hint: NonNullable<DateField['inputHint']>) {
    this.#inputHint = hint
    return this
  }

  /**
   * Returns a copy carrying the same settings. The copy is independent, so
   * changing it leaves the original alone — which is what lets one field be
   * reused and then adjusted.
   */
  clone(): DateFieldBuilder<Name> {
    const cloned = new DateFieldBuilder(this.#name)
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
      kind: 'date',
      name: this.#name,
      label: this.#label ?? '',
      ...(this.#description !== undefined ? { description: this.#description } : {}),
      ...(this.#format !== undefined ? { format: this.#format } : {}),
      ...(this.#inputHint !== undefined ? { inputHint: this.#inputHint } : {}),
    } satisfies DateField
  }
}
