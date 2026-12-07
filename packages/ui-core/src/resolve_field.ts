/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from '@usebacklit/protocol'

/** A field node with the options of one record, and the plain value of that record. */
export type ResolvedField<F extends Field = Field> = {
  /** The node, with each option that the record sets in place of the option of the node. */
  field: F
  /** The plain value of the record, such as a number or a string. */
  value: unknown
}

/**
 * Splits the value of one record into the field and the plain value. An
 * option that is set for one record goes with its value, as
 * `{ value, ...options }`. This function moves those options onto the node,
 * so a component reads each option from the field, and the value is plain.
 *
 * A value that is not `{ value, ...options }` comes back as it is, with the
 * node unchanged. A form uses it to keep only the plain values in its state.
 *
 * @example
 * ```ts
 * resolveField(node, { value: 3, max: 5 })
 * // { field: { ...node, max: 5 }, value: 3 }
 * ```
 */
export function resolveField<F extends Field>(node: F, value: unknown): ResolvedField<F> {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    !Object.hasOwn(value, 'value')
  ) {
    return { field: node, value }
  }

  const { value: plain, ...options } = value as { value: unknown }
  return { field: { ...node, ...options }, value: plain }
}
