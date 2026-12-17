/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Condition, ConditionPredicate, ConditionQuantifier } from '@usebacklit/protocol'
import type { DefectReporter } from '../defects/defect_reporters.ts'
import type { ConditionCheckOptions, ReportPredicateDefect, ValueStatePredicate } from '../types.ts'
import { ConditionValue } from './condition_value.ts'

/**
 * Evaluates a condition against form values. Use `pathsToWatch()` to find the fields
 * to watch. Run `evaluate()` again when any of their values change.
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
    const left = new ConditionValue(options.get(source, predicate.path))

    if (!('right' in predicate)) {
      return this.#testValueState(predicate.op, left)
    }

    const right = new ConditionValue(
      'value' in predicate.right ? predicate.right.value : options.get(source, predicate.right.path)
    )

    if (!left.isFilled() || !right.isFilled()) {
      return false
    }

    const report: ReportPredicateDefect = (detail) =>
      this.#reportDefect(options.onDefect, predicate, detail)

    switch (predicate.op) {
      case 'eq':
        return left.equals(right)
      case 'neq':
        return !left.equals(right)

      case 'gt':
      case 'gte':
      case 'lt':
      case 'lte':
        return this.#testOrder(predicate.op, left, right, report)

      case 'text-contains':
      case 'text-starts-with':
      case 'text-ends-with':
        return this.#testText(predicate.op, left, right, report)

      case 'in':
      case 'not-in':
      case 'array-contains':
      case 'array-overlaps':
      case 'array-contains-all':
        return this.#testArray(predicate.op, left, right, report)

      case 'length-eq':
      case 'length-gt':
      case 'length-gte':
      case 'length-lt':
      case 'length-lte':
        return this.#testLength(predicate.op, left, right, report)
    }
  }

  /** Tests the state of the left value: missing, null, empty or filled. */
  #testValueState(op: ValueStatePredicate['op'], left: ConditionValue): boolean {
    switch (op) {
      case 'missing':
        return left.isMissing()
      case 'present':
        return !left.isMissing()
      case 'null':
        return left.isNull()
      case 'not-null':
        return !left.isNull()
      case 'empty':
        return left.isEmpty()
      case 'not-empty':
        return !left.isEmpty()
      case 'filled':
        return left.isFilled()
      case 'unfilled':
        return !left.isFilled()
    }
  }

  /**
   * Only two numbers or two strings support `<`, `<=`, `>` and `>=`.
   */
  #testOrder(
    op: 'gt' | 'gte' | 'lt' | 'lte',
    left: ConditionValue,
    right: ConditionValue,
    report: ReportPredicateDefect
  ): boolean {
    if (!left.canBeComparedWith(right)) {
      report(
        `expected two numbers or two strings, got ${left.describeType()} and ${right.describeType()}`
      )
      return false
    }
    const order = left.compareTo(right)
    switch (op) {
      case 'gt':
        return order > 0
      case 'gte':
        return order >= 0
      case 'lt':
        return order < 0
      case 'lte':
        return order <= 0
    }
  }

  /** Report a defect unless both operands are strings. */
  #testText(
    op: 'text-contains' | 'text-starts-with' | 'text-ends-with',
    left: ConditionValue,
    right: ConditionValue,
    report: ReportPredicateDefect
  ): boolean {
    if (!left.isText() || !right.isText()) {
      report(`expected two strings, got ${left.describeType()} and ${right.describeType()}`)
      return false
    }
    switch (op) {
      case 'text-contains':
        return left.containsText(right)
      case 'text-starts-with':
        return left.startsWithText(right)
      case 'text-ends-with':
        return left.endsWithText(right)
    }
  }

  /**
   * `in` and `not-in` require an array on the right. `array-contains` requires
   * one on the left. The other array operators require arrays on both sides.
   */
  #testArray(
    op: 'in' | 'not-in' | 'array-contains' | 'array-overlaps' | 'array-contains-all',
    left: ConditionValue,
    right: ConditionValue,
    report: ReportPredicateDefect
  ): boolean {
    switch (op) {
      case 'in':
      case 'not-in': {
        if (!right.isList()) {
          report(`expected an array on the right, got ${right.describeType()}`)
          return false
        }
        return op === 'in' ? left.isIn(right) : !left.isIn(right)
      }

      case 'array-contains': {
        if (!left.isList()) {
          report(`expected an array on the left, got ${left.describeType()}`)
          return false
        }
        return left.includes(right)
      }

      case 'array-overlaps':
      case 'array-contains-all': {
        if (!left.isList() || !right.isList()) {
          report(`expected two arrays, got ${left.describeType()} and ${right.describeType()}`)
          return false
        }
        return op === 'array-overlaps' ? left.overlaps(right) : left.includesAll(right)
      }
    }
  }

  /**
   * Compares the length of a string or array with a number.
   */
  #testLength(
    op: 'length-eq' | 'length-gt' | 'length-gte' | 'length-lt' | 'length-lte',
    left: ConditionValue,
    right: ConditionValue,
    report: ReportPredicateDefect
  ): boolean {
    if (!left.hasLength() || !right.isNumber()) {
      report(
        `expected a string or array on the left and a number on the right, got ${left.describeType()} and ${right.describeType()}`
      )
      return false
    }
    const order = left.compareLengthTo(right)
    switch (op) {
      case 'length-eq':
        return order === 0
      case 'length-gt':
        return order > 0
      case 'length-gte':
        return order >= 0
      case 'length-lt':
        return order < 0
      case 'length-lte':
        return order <= 0
    }
  }

  /**
   * Evaluate the condition relative to each item. Unlike Array.every, both
   * `some` and `every` return false for an empty array. Missing and null values
   * also return false. Report any other non-array value as a defect.
   */
  #testQuantifier(
    quantifier: ConditionQuantifier,
    source: unknown,
    options: ConditionCheckOptions
  ): boolean {
    const arrayValue = new ConditionValue(options.get(source, quantifier.path))

    if (arrayValue.isMissing() || arrayValue.isNull()) {
      return false
    }

    const items = arrayValue.asArray()
    if (items === undefined) {
      this.#reportDefect(
        options.onDefect,
        quantifier,
        `expected an array, got ${arrayValue.describeType()}`
      )
      return false
    }

    if (items.length === 0) {
      return false
    }

    const test = (item: unknown) => this.#testCondition(quantifier.condition, item, options)
    return quantifier.op === 'some' ? items.some(test) : items.every(test)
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
