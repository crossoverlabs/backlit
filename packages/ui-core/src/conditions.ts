/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Condition, ConditionPredicate, ConditionQuantifier } from '@usebacklit/protocol'
import type { DefectReporter } from './defect_reporters.ts'

/** What `evaluateCondition` needs from its caller. */
export interface EvaluateConditionOptions {
  /** Reads the value at a path of the form data. */
  read: (path: string) => unknown
  /** Reads the value at a path inside one array member, for a quantifier. */
  readIn: (member: unknown, path: string) => unknown
  /** Receives each defect. */
  onDefect: DefectReporter
}

/** Reports a predicate or a quantifier whose runtime values do not fit its operation. */
function reportDefect(
  onDefect: DefectReporter,
  member: { path: string; op: string },
  detail: string
): void {
  onDefect({
    message: `condition "${member.op}" on "${member.path}" ${detail}; the predicate is false.`,
  })
}

/** The word a defect report uses for a value's shape. */
function shapeOf(value: unknown): string {
  if (value === null) {
    return 'null'
  }
  return Array.isArray(value) ? 'array' : typeof value
}

/** Whether a value is absent: the path does not exist or holds `undefined`. */
function isMissing(value: unknown): boolean {
  return value === undefined
}

/** Whether a value is an empty string or an empty array. */
function isEmpty(value: unknown): boolean {
  return value === '' || (Array.isArray(value) && value.length === 0)
}

/** Whether a value is present, not `null` and not empty. `false` and `0` are filled. */
function isFilled(value: unknown): boolean {
  return !isMissing(value) && value !== null && !isEmpty(value)
}

/** Whether a value is one of the two shapes that carry a length. */
function hasLength(value: unknown): value is string | unknown[] {
  return typeof value === 'string' || Array.isArray(value)
}

/**
 * Whether a value counts as no value for a comparison: the same values as
 * `unfilled`. A comparison with no value on either side is false.
 */
function hasNoValue(value: unknown): boolean {
  return !isFilled(value)
}

/**
 * Compares two values of the same ordered type. Two numbers and two strings
 * compare; a mixed pair or any other type has no order and returns `undefined`
 * so the caller can report it.
 */
function compareOrdered(
  op: 'gt' | 'gte' | 'lt' | 'lte',
  left: unknown,
  right: unknown
): boolean | undefined {
  if (typeof left === 'number' && typeof right === 'number') {
    return compare(op, left, right)
  }
  if (typeof left === 'string' && typeof right === 'string') {
    return compare(op, left, right)
  }
  return undefined
}

/**
 * Applies an ordered operator to two values of one ordered type: two numbers,
 * or two strings.
 */
function compare<Value extends number | string>(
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

/**
 * Tests one predicate against the values its reader returns. The value-state
 * operations read only the left path and have exact meanings. Every other
 * operation reads its right operand — a literal, or another path — and
 * compares without coercion.
 *
 * A comparison with no value on either side is false, `eq` and `neq`
 * included, and it is not a defect: an unfilled control is a normal state,
 * and it must not trigger a condition. No value is the same as `unfilled`:
 * `undefined`, `null`, `''` or `[]`. A comparison whose sides have the wrong
 * shape for the operation is false and is reported, because the SDK typed the
 * literal against the field and a mismatch means a control wrote the wrong
 * shape.
 */
function testPredicate(predicate: ConditionPredicate, options: EvaluateConditionOptions): boolean {
  const { read, onDefect } = options
  const left = read(predicate.path)
  const report = (detail: string) => reportDefect(onDefect, predicate, detail)

  switch (predicate.op) {
    case 'missing':
      return isMissing(left)
    case 'present':
      return !isMissing(left)
    case 'null':
      return left === null
    case 'not-null':
      return left !== null
    case 'empty':
      return isEmpty(left)
    case 'not-empty':
      return !isEmpty(left)
    case 'filled':
      return isFilled(left)
    case 'unfilled':
      return !isFilled(left)
  }

  const right = 'value' in predicate.right ? predicate.right.value : read(predicate.right.path)

  if (hasNoValue(left) || hasNoValue(right)) {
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
      const ordered = compareOrdered(predicate.op, left, right)
      if (ordered === undefined) {
        report(`compared a ${shapeOf(left)} with a ${shapeOf(right)}`)
        return false
      }
      return ordered
    }

    case 'in':
    case 'not-in': {
      if (!Array.isArray(right)) {
        report(`expected an array on the right, got a ${shapeOf(right)}`)
        return false
      }
      const member = right.includes(left)
      return predicate.op === 'in' ? member : !member
    }

    case 'text-contains':
    case 'text-starts-with':
    case 'text-ends-with': {
      if (typeof left !== 'string' || typeof right !== 'string') {
        report(`compared a ${shapeOf(left)} with a ${shapeOf(right)}`)
        return false
      }
      if (predicate.op === 'text-contains') {
        return left.includes(right)
      }
      return predicate.op === 'text-starts-with' ? left.startsWith(right) : left.endsWith(right)
    }

    case 'array-contains': {
      if (!Array.isArray(left)) {
        report(`expected an array on the left, got a ${shapeOf(left)}`)
        return false
      }
      return left.includes(right)
    }

    case 'array-overlaps':
    case 'array-contains-all': {
      if (!Array.isArray(left) || !Array.isArray(right)) {
        report(`compared a ${shapeOf(left)} with a ${shapeOf(right)}`)
        return false
      }
      return predicate.op === 'array-overlaps'
        ? right.some((member) => left.includes(member))
        : right.every((member) => left.includes(member))
    }

    case 'length-eq':
    case 'length-gt':
    case 'length-gte':
    case 'length-lt':
    case 'length-lte': {
      if (!hasLength(left) || typeof right !== 'number') {
        report(`compared the length of a ${shapeOf(left)} with a ${shapeOf(right)}`)
        return false
      }
      const length = left.length
      switch (predicate.op) {
        case 'length-eq':
          return length === right
        case 'length-gt':
          return length > right
        case 'length-gte':
          return length >= right
        case 'length-lt':
          return length < right
        case 'length-lte':
          return length <= right
      }
    }
  }
}

/**
 * Tests a quantifier over the members of the array at its path. Each member is
 * the root of the child condition, so a path inside it is read against the
 * member alone, through `readIn`. An array with no value (`undefined`,
 * `null` or `[]`) makes `some` and `every` false, like a comparison with no
 * value. Any other non-array value is a defect and makes the quantifier false.
 */
function testQuantifier(
  quantifier: ConditionQuantifier,
  options: EvaluateConditionOptions
): boolean {
  const members = options.read(quantifier.path)

  if (members === undefined || members === null) {
    return false
  }

  if (!Array.isArray(members)) {
    reportDefect(options.onDefect, quantifier, `expected an array, got a ${shapeOf(members)}`)
    return false
  }

  if (members.length === 0) {
    return false
  }

  const test = (member: unknown) =>
    evaluateCondition(quantifier.condition, {
      ...options,
      read: (path) => options.readIn(member, path),
    })

  return quantifier.op === 'some' ? members.some(test) : members.every(test)
}

/**
 * Evaluates a condition tree against the values `read` returns for each path.
 * The readers are the caller's: a gate reads the form's store, and a
 * quantifier reads one array member through `readIn`. Groups stop at the first
 * member that decides them.
 */
export function evaluateCondition(
  condition: Condition,
  options: EvaluateConditionOptions
): boolean {
  switch (condition.kind) {
    case 'condition-predicate':
      return testPredicate(condition, options)

    case 'condition-quantifier':
      return testQuantifier(condition, options)

    case 'condition-group': {
      const test = (member: Condition) => evaluateCondition(member, options)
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
 * Collects the paths a condition reads, so a subscriber can watch exactly
 * those. A quantifier contributes its array path only: a change to any
 * member is a change to the array.
 */
export function collectConditionPaths(condition: Condition): string[] {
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

  visit(condition)
  return [...paths]
}
