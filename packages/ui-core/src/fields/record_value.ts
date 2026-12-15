/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from '@usebacklit/protocol'

/**
 * The value of one record with the options that the record sets,
 * `{ value, ...options }`. It merges the record's options onto the field
 * node, so a component reads each option from `field`, and keeps the plain
 * value on `value`.
 *
 * A value that is not `{ value, ...options }` leaves the field unchanged and
 * keeps the value as it is. A form reads a record value through this class
 * so its state holds only plain values.
 *
 * @example
 * ```ts
 * const record = new RecordValue(node, { value: 3, max: 5 })
 * // record.field is { ...node, max: 5 }, record.value is 3
 * ```
 */
export class RecordValue<F extends Field = Field> {
  #field: F
  #value: unknown

  constructor(field: F, value: unknown) {
    if (
      typeof value !== 'object' ||
      value === null ||
      Array.isArray(value) ||
      !Object.hasOwn(value, 'value')
    ) {
      this.#field = field
      this.#value = value
      return
    }

    const { value: plain, ...options } = value as { value: unknown }
    this.#field = { ...field, ...options }
    this.#value = plain
  }

  /** The field node, with each option that the record sets in place of the option of the node. */
  get field(): F {
    return this.#field
  }

  /** The plain value of the record, such as a number or a string. */
  get value(): unknown {
    return this.#value
  }
}
