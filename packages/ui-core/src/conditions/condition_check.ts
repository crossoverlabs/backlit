/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  Condition,
  ConditionOperand,
  ConditionPredicate,
  ConditionQuantifier,
} from '@usebacklit/protocol'
import type { DefectReporter } from '../defect_reporters.ts'
import { ConditionValue } from './condition_value.ts'

/** What `ConditionCheck.evaluate` needs from its caller. */
export type ConditionCheckOptions = {
  /** The form values. They can have any shape. */
  values: unknown
  /**
   * Gives the value at `path` inside `source`. The check reads the form
   * values at the top level, and one array item inside a quantifier.
   */
  get: (source: unknown, path: string) => unknown
  /** Receives each defect. */
  onDefect: DefectReporter
}

/** A predicate that reads a right operand. */
type Comparison = Extract<ConditionPredicate, { right: ConditionOperand }>

/** A predicate that reads only the state of its left path. */
type ValueState = Exclude<ConditionPredicate, Comparison>

/** Reports a defect of the predicate under test, with the detail of the problem. */
type ReportDetail = (detail: string) => void

/**
 * One condition, and the check of the condition against the form values.
 * A gate makes one check for each condition, and evaluates it on each change
 * of the paths that the condition reads.
 */
export class ConditionCheck {
  #condition: Condition

  constructor(condition: Condition) {
    this.#condition = condition
  }

  /**
   * Gives each path that the condition reads, so a subscriber can watch
   * exactly those. A quantifier gives its array path only: a change to an
   * item is a change to the array.
   */
  paths(): string[] {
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
   * Gives whether the condition holds for the form values. The check reads
   * each path with `get`: inside the form values at the top level, and inside
   * one array item for a quantifier. A group stops at the first member that
   * decides it.
   */
  evaluate(options: ConditionCheckOptions): boolean {
    return this.#testCondition(this.#condition, options.values, options)
  }

  /** Tests one condition of the tree, with each path read inside `source`. */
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
   * Tests one predicate. The value-state operations read only the left path,
   * and have exact meanings. Each other operation reads its right operand, a
   * literal or another path, and compares with no coercion.
   *
   * A comparison with no value on either side is false, `eq` and `neq`
   * included, and it is not a defect: an unfilled control is a normal state,
   * and it must not trigger a condition. No value is the same as `unfilled`:
   * `undefined`, `null`, `''` or `[]`. A comparison whose sides have the wrong
   * shape for the operation is false and is reported, because the SDK typed
   * the literal against the field, and a mismatch means that a control wrote
   * the wrong shape.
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

    const report: ReportDetail = (detail) => this.#reportDefect(options.onDefect, predicate, detail)

    switch (predicate.op) {
      case 'eq':
        return left.value === right.value
      case 'neq':
        return left.value !== right.value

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
  #testValueState(op: ValueState['op'], left: ConditionValue): boolean {
    switch (op) {
      case 'missing':
        return left.isMissing()
      case 'present':
        return !left.isMissing()
      case 'null':
        return left.value === null
      case 'not-null':
        return left.value !== null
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
   * Tests the order of two numbers or two strings. A mixed pair, or a pair of
   * another type, has no order, and is a defect.
   */
  #testOrder(
    op: 'gt' | 'gte' | 'lt' | 'lte',
    left: ConditionValue,
    right: ConditionValue,
    report: ReportDetail
  ): boolean {
    if (typeof left.value === 'number' && typeof right.value === 'number') {
      return this.#compare(op, left.value, right.value)
    }
    if (typeof left.value === 'string' && typeof right.value === 'string') {
      return this.#compare(op, left.value, right.value)
    }
    report(`compared a ${left.toShape()} with a ${right.toShape()}`)
    return false
  }

  /** Applies an order operation to two values of one ordered type. */
  #compare<Value extends number | string>(
    op: 'gt' | 'gte' | 'lt' | 'lte',
    left: Value,
    right: Value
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

  /** Tests a text operation. Each side must be a string, or it is a defect. */
  #testText(
    op: 'text-contains' | 'text-starts-with' | 'text-ends-with',
    left: ConditionValue,
    right: ConditionValue,
    report: ReportDetail
  ): boolean {
    if (typeof left.value !== 'string' || typeof right.value !== 'string') {
      report(`compared a ${left.toShape()} with a ${right.toShape()}`)
      return false
    }
    switch (op) {
      case 'text-contains':
        return left.value.includes(right.value)
      case 'text-starts-with':
        return left.value.startsWith(right.value)
      case 'text-ends-with':
        return left.value.endsWith(right.value)
    }
  }

  /**
   * Tests an array operation. `in` and `not-in` need an array on the right,
   * `array-contains` needs an array on the left, and `array-overlaps` and
   * `array-contains-all` need an array on each side. Another shape is a
   * defect.
   */
  #testArray(
    op: 'in' | 'not-in' | 'array-contains' | 'array-overlaps' | 'array-contains-all',
    left: ConditionValue,
    right: ConditionValue,
    report: ReportDetail
  ): boolean {
    const leftItems = left.value
    const rightItems = right.value

    switch (op) {
      case 'in':
      case 'not-in': {
        if (!Array.isArray(rightItems)) {
          report(`expected an array on the right, got a ${right.toShape()}`)
          return false
        }
        const included = rightItems.includes(leftItems)
        return op === 'in' ? included : !included
      }

      case 'array-contains': {
        if (!Array.isArray(leftItems)) {
          report(`expected an array on the left, got a ${left.toShape()}`)
          return false
        }
        return leftItems.includes(rightItems)
      }

      case 'array-overlaps':
      case 'array-contains-all': {
        if (!Array.isArray(leftItems) || !Array.isArray(rightItems)) {
          report(`compared a ${left.toShape()} with a ${right.toShape()}`)
          return false
        }
        return op === 'array-overlaps'
          ? rightItems.some((item) => leftItems.includes(item))
          : rightItems.every((item) => leftItems.includes(item))
      }
    }
  }

  /**
   * Tests the length of a string or an array against a number. Another shape
   * on either side is a defect.
   */
  #testLength(
    op: 'length-eq' | 'length-gt' | 'length-gte' | 'length-lt' | 'length-lte',
    left: ConditionValue,
    right: ConditionValue,
    report: ReportDetail
  ): boolean {
    if (!left.hasLength() || typeof right.value !== 'number') {
      report(`compared the length of a ${left.toShape()} with a ${right.toShape()}`)
      return false
    }
    const length = left.value.length
    switch (op) {
      case 'length-eq':
        return length === right.value
      case 'length-gt':
        return length > right.value
      case 'length-gte':
        return length >= right.value
      case 'length-lt':
        return length < right.value
      case 'length-lte':
        return length <= right.value
    }
  }

  /**
   * Tests a quantifier over the items of the array at its path. Each item is
   * the root of the child condition, so the check reads each path of the
   * child inside the item alone. An array with no value (`undefined`, `null`
   * or `[]`) makes `some` and `every` false, like a comparison with no value.
   * Another value that is not an array is a defect, and makes the quantifier
   * false.
   */
  #testQuantifier(
    quantifier: ConditionQuantifier,
    source: unknown,
    options: ConditionCheckOptions
  ): boolean {
    const items = new ConditionValue(options.get(source, quantifier.path))

    if (items.isMissing() || items.value === null) {
      return false
    }

    if (!Array.isArray(items.value)) {
      this.#reportDefect(
        options.onDefect,
        quantifier,
        `expected an array, got a ${items.toShape()}`
      )
      return false
    }

    if (items.isEmpty()) {
      return false
    }

    const test = (item: unknown) => this.#testCondition(quantifier.condition, item, options)
    return quantifier.op === 'some' ? items.value.some(test) : items.value.every(test)
  }

  /** Reports a predicate or a quantifier whose values do not fit its operation. */
  #reportDefect(
    onDefect: DefectReporter,
    member: { path: string; op: string },
    detail: string
  ): void {
    onDefect({
      message: `condition "${member.op}" on "${member.path}" ${detail}; the predicate is false.`,
    })
  }
}
