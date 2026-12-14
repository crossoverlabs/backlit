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
 * gives the states of the value, its shape, and each operation of a
 * condition on two values. An operation on two values of the wrong shape is
 * false: the caller tests the shape first, to report it.
 */
export class ConditionValue {
  #value: unknown

  constructor(value: unknown) {
    this.#value = value
  }

  /** Whether the value is absent: the path does not exist or holds `undefined`. */
  isMissing(): boolean {
    return this.#value === undefined
  }

  /** Whether the value is `null`. */
  isNull(): boolean {
    return this.#value === null
  }

  /** Whether the value is an empty string or an empty array. */
  isEmpty(): boolean {
    return this.#value === '' || (Array.isArray(this.#value) && this.#value.length === 0)
  }

  /**
   * Whether the value is present, not `null` and not empty. `false` and `0`
   * are filled. A comparison reads a value that is not filled as no value.
   */
  isFilled(): boolean {
    return !this.isMissing() && !this.isNull() && !this.isEmpty()
  }

  /** Whether the value is a string. */
  isText(): boolean {
    return typeof this.#value === 'string'
  }

  /** Whether the value is a number. */
  isNumber(): boolean {
    return typeof this.#value === 'number'
  }

  /** Whether the value is an array. */
  isList(): boolean {
    return Array.isArray(this.#value)
  }

  /** Whether the value is one of the two shapes that carry a length: a string or an array. */
  hasLength(): boolean {
    return this.isText() || this.isList()
  }

  /** Whether the value and `other` are two numbers or two strings, so they have an order. */
  isOrderedWith(other: ConditionValue): boolean {
    return (this.isNumber() && other.isNumber()) || (this.isText() && other.isText())
  }

  /** The word that a defect message uses for the shape of the value. */
  toShape(): string {
    if (this.isNull()) {
      return 'null'
    }
    return this.isList() ? 'array' : typeof this.#value
  }

  /** The items of an array value, or `undefined` for another shape. */
  toItems(): unknown[] | undefined {
    return Array.isArray(this.#value) ? this.#value : undefined
  }

  /** Whether the two values are the same, with no coercion. */
  equals(other: ConditionValue): boolean {
    return this.#value === other.#value
  }

  /**
   * Compares the value with `other`. It gives a negative number when the
   * value comes first, `0` when the two are equal, and a positive number when
   * `other` comes first. It gives `NaN` when the pair has no order, so each
   * test of the result is false: a pair of another shape, or `NaN`.
   */
  compareTo(other: ConditionValue): number {
    const left = this.#value
    const right = other.#value
    if (
      (typeof left === 'number' && typeof right === 'number') ||
      (typeof left === 'string' && typeof right === 'string')
    ) {
      if (left < right) {
        return -1
      }
      if (left > right) {
        return 1
      }
      return left === right ? 0 : Number.NaN
    }
    return Number.NaN
  }

  /**
   * Compares the length of the value with the number in `other`, as
   * `compareTo` does. It gives `NaN` when the value has no length, or when
   * `other` is not a number.
   */
  compareLengthTo(other: ConditionValue): number {
    const value = this.#value
    const length = other.#value
    if ((typeof value !== 'string' && !Array.isArray(value)) || typeof length !== 'number') {
      return Number.NaN
    }
    return value.length - length
  }

  /** Whether the value is a string that contains the string in `other`. */
  containsText(other: ConditionValue): boolean {
    const text = this.#value
    const part = other.#value
    return typeof text === 'string' && typeof part === 'string' && text.includes(part)
  }

  /** Whether the value is a string that starts with the string in `other`. */
  startsWithText(other: ConditionValue): boolean {
    const text = this.#value
    const part = other.#value
    return typeof text === 'string' && typeof part === 'string' && text.startsWith(part)
  }

  /** Whether the value is a string that ends with the string in `other`. */
  endsWithText(other: ConditionValue): boolean {
    const text = this.#value
    const part = other.#value
    return typeof text === 'string' && typeof part === 'string' && text.endsWith(part)
  }

  /** Whether the value is an item of the array in `other`. */
  isIn(other: ConditionValue): boolean {
    const items = other.#value
    return Array.isArray(items) && items.includes(this.#value)
  }

  /** Whether the value is an array that holds the value of `other` as an item. */
  includes(other: ConditionValue): boolean {
    const items = this.#value
    return Array.isArray(items) && items.includes(other.#value)
  }

  /** Whether the value and `other` are two arrays with at least one item in common. */
  overlaps(other: ConditionValue): boolean {
    const items = this.#value
    const wanted = other.#value
    return (
      Array.isArray(items) && Array.isArray(wanted) && wanted.some((item) => items.includes(item))
    )
  }

  /** Whether the value and `other` are two arrays, and the value holds each item of `other`. */
  includesAll(other: ConditionValue): boolean {
    const items = this.#value
    const wanted = other.#value
    return (
      Array.isArray(items) && Array.isArray(wanted) && wanted.every((item) => items.includes(item))
    )
  }
}
