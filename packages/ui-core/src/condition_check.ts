/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Condition, ConditionPredicate, ConditionQuantifier } from '@usebacklit/protocol'

import type { ConditionCheckOptions, DefectReporter } from './types.ts'

/**
 * Evaluates a condition against form values. Use `pathsToWatch()` to find the
 * fields to watch. Run `evaluate()` again when any of their values change.
 */
export class ConditionCheck {
  #condition: Condition

  constructor(condition: Condition) {
    this.#condition = condition
  }

  /**
   * Returns the paths a subscriber needs to watch. For `some` and `every`,
   * watching the array covers changes to any of its items.
   */
  pathsToWatch(): string[] {
    const paths = new Set<string>()

    const visit = (member: Condition) => {
      switch (member.kind) {
        case 'condition-predicate':
          paths.add(member.path)
          if ('right' in member && 'path' in member.right) {
            paths.add(member.right.path)
          }
          return
        case 'condition-quantifier':
          paths.add(member.path)
          return
        case 'condition-group':
          member.conditions.forEach(visit)
      }
    }

    visit(this.#condition)
    return [...paths]
  }

  /**
   * Evaluates the condition against the form values. Inside `some` or `every`,
   * paths are relative to the current item. Groups stop as soon as the
   * result is known.
   */
  evaluate(options: ConditionCheckOptions): boolean {
    return this.#testCondition(this.#condition, options.values, options)
  }

  /** Evaluate one condition relative to `source`. */
  #testCondition(condition: Condition, source: unknown, options: ConditionCheckOptions): boolean {
    switch (condition.kind) {
      case 'condition-predicate':
        return this.#testPredicate(condition, source, options)

      case 'condition-quantifier':
        return this.#testQuantifier(condition, source, options)

      case 'condition-group': {
        const test = (member: Condition) => this.#testCondition(member, source, options)
        switch (condition.op) {
          case 'all':
            return condition.conditions.every(test)
          case 'any':
            return condition.conditions.some(test)
          case 'none':
            return !condition.conditions.some(test)
        }
      }
    }
  }

  /**
   * State checks only read the left operand. Comparisons also read a literal
   * or another field and never coerce types.
   *
   * An unfilled field is normal while the user edits a form. If either side
   * is unfilled, even `eq` and `neq` return false. If both sides are filled
   * but their types do not match the operator, report a defect.
   */
  #testPredicate(
    predicate: ConditionPredicate,
    source: unknown,
    options: ConditionCheckOptions
  ): boolean {
    const left = options.get(source, predicate.path)

    if (!('right' in predicate)) {
      switch (predicate.op) {
        case 'missing':
          return left === undefined
        case 'present':
          return left !== undefined
        case 'null':
          return left === null
        case 'not-null':
          return left !== null
        case 'empty':
          return this.#isEmpty(left)
        case 'not-empty':
          return !this.#isEmpty(left)
        case 'filled':
          return this.#isFilled(left)
        case 'unfilled':
          return !this.#isFilled(left)
      }
    }

    const right =
      'value' in predicate.right ? predicate.right.value : options.get(source, predicate.right.path)

    if (!this.#isFilled(left) || !this.#isFilled(right)) {
      return false
    }

    switch (predicate.op) {
      case 'eq':
        return left === right
      case 'neq':
        return left !== right

      case 'gt':
      case 'gte':
      case 'lt':
      case 'lte': {
        if (typeof left === 'number' && typeof right === 'number') {
          return this.#compareOrder(predicate.op, left, right)
        }
        if (typeof left === 'string' && typeof right === 'string') {
          return this.#compareOrder(predicate.op, left, right)
        }
        this.#reportDefect(
          options.onDefect,
          predicate,
          `expected two numbers or two strings, got ${this.#describeType(left)} and ${this.#describeType(right)}`
        )
        return false
      }

      case 'text-contains':
      case 'text-starts-with':
      case 'text-ends-with': {
        if (typeof left !== 'string' || typeof right !== 'string') {
          this.#reportDefect(
            options.onDefect,
            predicate,
            `expected two strings, got ${this.#describeType(left)} and ${this.#describeType(right)}`
          )
          return false
        }
        return this.#compareText(predicate.op, left, right)
      }

      case 'in':
      case 'not-in': {
        if (!Array.isArray(right)) {
          this.#reportDefect(
            options.onDefect,
            predicate,
            `expected an array on the right, got ${this.#describeType(right)}`
          )
          return false
        }
        return predicate.op === 'in' ? right.includes(left) : !right.includes(left)
      }

      case 'array-contains': {
        if (!Array.isArray(left)) {
          this.#reportDefect(
            options.onDefect,
            predicate,
            `expected an array on the left, got ${this.#describeType(left)}`
          )
          return false
        }
        return left.includes(right)
      }

      case 'array-overlaps':
      case 'array-contains-all': {
        if (!Array.isArray(left) || !Array.isArray(right)) {
          this.#reportDefect(
            options.onDefect,
            predicate,
            `expected two arrays, got ${this.#describeType(left)} and ${this.#describeType(right)}`
          )
          return false
        }
        return predicate.op === 'array-overlaps'
          ? right.some((item) => left.includes(item))
          : right.every((item) => left.includes(item))
      }

      case 'length-eq':
      case 'length-gt':
      case 'length-gte':
      case 'length-lt':
      case 'length-lte': {
        const hasLength = typeof left === 'string' || Array.isArray(left)
        if (!hasLength || typeof right !== 'number') {
          this.#reportDefect(
            options.onDefect,
            predicate,
            `expected a string or array on the left and a number on the right, got ${this.#describeType(left)} and ${this.#describeType(right)}`
          )
          return false
        }
        return this.#compareLength(predicate.op, left.length, right)
      }
    }
  }

  /**
   * Evaluate the condition relative to each item. Both `some` and `every`
   * return false for an empty array, missing, or null values. Report any
   * other non-array value as a defect.
   */
  #testQuantifier(
    quantifier: ConditionQuantifier,
    source: unknown,
    options: ConditionCheckOptions
  ): boolean {
    const raw = options.get(source, quantifier.path)

    if (raw === undefined || raw === null) {
      return false
    }

    if (!Array.isArray(raw)) {
      this.#reportDefect(
        options.onDefect,
        quantifier,
        `expected an array, got ${this.#describeType(raw)}`
      )
      return false
    }

    if (raw.length === 0) {
      return false
    }

    const test = (item: unknown) => this.#testCondition(quantifier.condition, item, options)
    return quantifier.op === 'some' ? raw.some(test) : raw.every(test)
  }

  #compareOrder<T extends number | string>(
    op: 'gt' | 'gte' | 'lt' | 'lte',
    left: T,
    right: T
  ): boolean {
    switch (op) {
      case 'gt':
        return left > right
      case 'gte':
        return left >= right
      case 'lt':
        return left < right
      case 'lte':
        return left <= right
    }
  }

  #compareText(
    op: 'text-contains' | 'text-starts-with' | 'text-ends-with',
    left: string,
    right: string
  ): boolean {
    switch (op) {
      case 'text-contains':
        return left.includes(right)
      case 'text-starts-with':
        return left.startsWith(right)
      case 'text-ends-with':
        return left.endsWith(right)
    }
  }

  #compareLength(
    op: 'length-eq' | 'length-gt' | 'length-gte' | 'length-lt' | 'length-lte',
    leftLength: number,
    right: number
  ): boolean {
    switch (op) {
      case 'length-eq':
        return leftLength === right
      case 'length-gt':
        return leftLength > right
      case 'length-gte':
        return leftLength >= right
      case 'length-lt':
        return leftLength < right
      case 'length-lte':
        return leftLength <= right
    }
  }

  #isEmpty(value: unknown): boolean {
    return value === '' || (Array.isArray(value) && value.length === 0)
  }

  #isFilled(value: unknown): boolean {
    return value !== undefined && value !== null && !this.#isEmpty(value)
  }

  #describeType(value: unknown): string {
    if (value === null) {
      return 'null'
    }
    if (value === undefined) {
      return 'undefined'
    }
    if (Array.isArray(value)) {
      return 'an array'
    }
    const type = typeof value
    return type === 'object' ? 'an object' : `a ${type}`
  }

  /** Include the operator and field path in the defect message. */
  #reportDefect(
    onDefect: DefectReporter,
    member: { path: string; op: string },
    detail: string
  ): void {
    onDefect({
      message: `condition "${member.op}" on "${member.path}" ${detail}. This condition is false.`,
    })
  }
}
