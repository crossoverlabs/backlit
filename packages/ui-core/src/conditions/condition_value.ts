/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Wraps a form value or a literal so a condition can check its type before
 * comparing it. The caller reports type mismatches as defects.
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
   * Treats missing values, `null`, empty strings and empty arrays as unfilled.
   * Both `false` and `0` count as filled.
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

  /** Only strings and arrays support length comparisons. */
  hasLength(): boolean {
    return this.isText() || this.isList()
  }

  /** Returns true if both values are numbers or both are strings. */
  canBeComparedWith(other: ConditionValue): boolean {
    return (this.isNumber() && other.isNumber()) || (this.isText() && other.isText())
  }

  /** Describe the value’s type when reporting a condition defect. */
  describeType(): string {
    if (this.isNull()) {
      return 'null'
    }
    if (this.isMissing()) {
      return 'undefined'
    }
    if (this.isList()) {
      return 'an array'
    }
    const type = typeof this.#value
    return type === 'object' ? 'an object' : `a ${type}`
  }

  /** Returns the array or `undefined` if the value is not an array. */
  asArray(): unknown[] | undefined {
    return Array.isArray(this.#value) ? this.#value : undefined
  }

  /** Whether the two values are the same, with no coercion. */
  equals(other: ConditionValue): boolean {
    return this.#value === other.#value
  }

  /**
   * Returns -1, 0 or 1 if this value is less than, equal to or greater than
   * `other`, respectively. Incompatible types and comparisons involving `NaN`
   * return `NaN`, so all four relational operators return false.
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
   * Subtracts `other` from the string or array length. Returns `NaN` if the
   * value has no length or `other` is not a number.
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

  /** Whether this array contains `other`. */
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

  /** Whether both values are arrays and this one contains every item in `other`. */
  includesAll(other: ConditionValue): boolean {
    const items = this.#value
    const wanted = other.#value
    return (
      Array.isArray(items) && Array.isArray(wanted) && wanted.every((item) => items.includes(item))
    )
  }
}
