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
 * Separate a record’s field options from its value. For `{ value, ...options }`,
 * merge the options into the field so the form stores only the value.
 * For plain values, keep the original field and value unchanged.
 *
 * @example
 * ```ts
 * const resolvedFieldValue = new RecordValue(node, { value: 3, max: 5 })
 * // resolvedFieldValue.field is { ...node, max: 5 }, resolvedFieldValue.value is 3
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

    const { value: fieldValue, ...recordOptions } = value as { value: unknown }
    this.#field = { ...field, ...recordOptions }
    this.#value = fieldValue
  }

  /** The field with this record’s overrides applied. */
  get field(): F {
    return this.#field
  }

  /** The plain value of the record, such as a number or a string. */
  get value(): unknown {
    return this.#value
  }
}
