/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * One value that a predicate reads: the value at a path of the form values,
 * a literal on the right of a comparison, or the array of a quantifier. It
 * gives the states of the value that the operations of a condition test.
 */
export class ConditionValue {
  /** The value as the caller read it. */
  readonly value: unknown

  constructor(value: unknown) {
    this.value = value
  }

  /** Whether the value is absent: the path does not exist or holds `undefined`. */
  isMissing(): boolean {
    return this.value === undefined
  }

  /** Whether the value is an empty string or an empty array. */
  isEmpty(): boolean {
    return this.value === '' || (Array.isArray(this.value) && this.value.length === 0)
  }

  /**
   * Whether the value is present, not `null` and not empty. `false` and `0`
   * are filled. A comparison reads a value that is not filled as no value.
   */
  isFilled(): boolean {
    return !this.isMissing() && this.value !== null && !this.isEmpty()
  }

  /** Whether the value is one of the two shapes that carry a length: a string or an array. */
  hasLength(): this is ConditionValue & { readonly value: string | unknown[] } {
    return typeof this.value === 'string' || Array.isArray(this.value)
  }

  /** The word that a defect message uses for the shape of the value. */
  toShape(): string {
    if (this.value === null) {
      return 'null'
    }
    return Array.isArray(this.value) ? 'array' : typeof this.value
  }
}
