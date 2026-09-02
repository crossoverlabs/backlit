/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { get } from 'react-hook-form'
import type { Condition, ConditionPredicate, ConditionQuantifier } from '@backlit/contract'

/** The predicates already reported by this client, keyed by path and operation. */
const reportedDefects = new Set<string>()

/**
 * Reports one predicate whose runtime values do not fit its operation
 * ([[0149]]). The SDK checked the literal against the field, so a mismatch
 * here is a protocol defect: a control wrote a value of the wrong shape. It is
 * reported once per path and operation, because a gate evaluates on every
 * change and the same defect would otherwise print on every keystroke.
 */
function reportDefect(predicate: { path: string; op: string }, detail: string): void {
  const key = `${predicate.path}:${predicate.op}`
  if (reportedDefects.has(key)) {
    return
  }

  reportedDefects.add(key)
  console.warn(
    `[backlit] condition "${predicate.op}" on "${predicate.path}" ${detail}; the predicate is false.`
  )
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

/** Whether either side is unset, which makes a comparison false without being a defect. */
function eitherUnset(left: unknown, right: unknown): boolean {
  return left === undefined || left === null || right === undefined || right === null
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
  const bothNumbers = typeof left === 'number' && typeof right === 'number'
  const bothStrings = typeof left === 'string' && typeof right === 'string'
  if (!bothNumbers && !bothStrings) {
    return undefined
  }

  switch (op) {
    case 'gt':
      return (left as number) > (right as number)
    case 'gte':
      return (left as number) >= (right as number)
    case 'lt':
      return (left as number) < (right as number)
    case 'lte':
      return (left as number) <= (right as number)
  }
}

/**
 * Tests one predicate against the values its reader returns. The value-state
 * operations read only the left path and have exact meanings ([[0149]]).
 * Every other operation reads its right operand — a literal, or another path —
 * and compares without coercion.
 *
 * A comparison with an unset side is false and is not a defect: an unfilled
 * control is a normal state. A comparison whose sides have the wrong shape for
 * the operation is false and is reported once, because the SDK typed the
 * literal against the field and a mismatch means a control wrote the wrong
 * shape.
 */
function testPredicate(predicate: ConditionPredicate, read: (path: string) => unknown): boolean {
  const left = read(predicate.path)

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

  switch (predicate.op) {
    case 'eq':
      return left === right
    case 'neq':
      return left !== right
  }

  if (eitherUnset(left, right)) {
    return false
  }

  switch (predicate.op) {
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const ordered = compareOrdered(predicate.op, left, right)
      if (ordered === undefined) {
        reportDefect(predicate, `compared a ${shapeOf(left)} with a ${shapeOf(right)}`)
        return false
      }
      return ordered
    }

    case 'in':
    case 'not-in': {
      if (!Array.isArray(right)) {
        reportDefect(predicate, `expected an array on the right, got a ${shapeOf(right)}`)
        return false
      }
      const member = right.includes(left)
      return predicate.op === 'in' ? member : !member
    }

    case 'text-contains':
    case 'text-starts-with':
    case 'text-ends-with': {
      if (typeof left !== 'string' || typeof right !== 'string') {
        reportDefect(predicate, `compared a ${shapeOf(left)} with a ${shapeOf(right)}`)
        return false
      }
      if (predicate.op === 'text-contains') {
        return left.includes(right)
      }
      return predicate.op === 'text-starts-with' ? left.startsWith(right) : left.endsWith(right)
    }

    case 'array-contains': {
      if (!Array.isArray(left)) {
        reportDefect(predicate, `expected an array on the left, got a ${shapeOf(left)}`)
        return false
      }
      return left.includes(right)
    }

    case 'array-overlaps':
    case 'array-contains-all': {
      if (!Array.isArray(left) || !Array.isArray(right)) {
        reportDefect(predicate, `compared a ${shapeOf(left)} with a ${shapeOf(right)}`)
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
        reportDefect(
          predicate,
          `compared the length of a ${shapeOf(left)} with a ${shapeOf(right)}`
        )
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
 * member alone ([[0147]]). An unset array has no members: `some` is false and
 * `every` is true. Any other non-array value is a defect and makes the
 * quantifier false.
 */
function testQuantifier(quantifier: ConditionQuantifier, read: (path: string) => unknown): boolean {
  const value = read(quantifier.path)
  const members = value === undefined || value === null ? [] : value

  if (!Array.isArray(members)) {
    reportDefect(quantifier, `expected an array, got a ${shapeOf(value)}`)
    return false
  }

  const test = (member: unknown) =>
    evaluateCondition(quantifier.condition, (path) => get(member, path) as unknown)

  return quantifier.op === 'some' ? members.some(test) : members.every(test)
}

/**
 * Evaluates a condition tree ([[0149]]) against the values `read` returns for
 * each path. The reader is the caller's: a gate reads the form's store, a
 * quantifier reads one array member. Groups stop at the first member that
 * decides them.
 */
export function evaluateCondition(condition: Condition, read: (path: string) => unknown): boolean {
  switch (condition.kind) {
    case 'condition-predicate':
      return testPredicate(condition, read)

    case 'condition-quantifier':
      return testQuantifier(condition, read)

    case 'condition-group': {
      const test = (member: Condition) => evaluateCondition(member, read)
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
 * Collects the form paths a condition reads, so a gate can subscribe to
 * exactly those. A quantifier contributes its array path only: a change to
 * any member is a change to the array. `scope` prefixes every path, which is
 * how a condition inside a repeater row reads against the row.
 */
export function collectConditionPaths(condition: Condition, scope?: string): string[] {
  const scoped = (path: string) => (scope === undefined ? path : `${scope}.${path}`)
  const paths = new Set<string>()

  const visit = (member: Condition) => {
    switch (member.kind) {
      case 'condition-predicate':
        paths.add(scoped(member.path))
        if ('right' in member && 'path' in member.right) {
          paths.add(scoped(member.right.path))
        }
        return
      case 'condition-quantifier':
        paths.add(scoped(member.path))
        return
      case 'condition-group':
        member.conditions.forEach(visit)
    }
  }

  visit(condition)
  return [...paths]
}
