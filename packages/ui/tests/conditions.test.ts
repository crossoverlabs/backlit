/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { get } from 'react-hook-form'
import type { Condition, ConditionPredicate } from '@backlit/contract'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { collectConditionPaths, evaluateCondition } from '../src/conditions.ts'

/** A reader over one plain object, the way a gate reads the form's store. */
function reader(data: Record<string, unknown>): (path: string) => unknown {
  return (path) => get(data, path) as unknown
}

/** A predicate with a literal or a path on the right, or none for a value-state operation. */
function predicate(
  path: string,
  op: ConditionPredicate['op'],
  right?: { value: unknown } | { path: string }
): ConditionPredicate {
  return { kind: 'condition-predicate', path, op, ...(right && { right }) } as ConditionPredicate
}

function group(op: 'all' | 'any' | 'none', ...conditions: Condition[]): Condition {
  return { kind: 'condition-group', op, conditions: conditions as [Condition, ...Condition[]] }
}

function quantifier(path: string, op: 'some' | 'every', condition: Condition): Condition {
  return { kind: 'condition-quantifier', path, op, condition }
}

const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

afterEach(() => {
  warn.mockClear()
})

describe('evaluateCondition | value state', () => {
  const values = {
    text: 'a',
    blank: '',
    zero: 0,
    off: false,
    nothing: null,
    list: [1],
    none: [],
  }
  const read = reader(values)

  test('missing and present read whether the path holds anything', () => {
    expect(evaluateCondition(predicate('absent', 'missing'), read)).toBe(true)
    expect(evaluateCondition(predicate('nothing', 'missing'), read)).toBe(false)
    expect(evaluateCondition(predicate('blank', 'present'), read)).toBe(true)
    expect(evaluateCondition(predicate('absent', 'present'), read)).toBe(false)
  })

  test('null and not-null test the exact value', () => {
    expect(evaluateCondition(predicate('nothing', 'null'), read)).toBe(true)
    expect(evaluateCondition(predicate('absent', 'null'), read)).toBe(false)
    expect(evaluateCondition(predicate('absent', 'not-null'), read)).toBe(true)
    expect(evaluateCondition(predicate('nothing', 'not-null'), read)).toBe(false)
  })

  test('empty and not-empty test an empty string or array', () => {
    expect(evaluateCondition(predicate('blank', 'empty'), read)).toBe(true)
    expect(evaluateCondition(predicate('none', 'empty'), read)).toBe(true)
    expect(evaluateCondition(predicate('zero', 'empty'), read)).toBe(false)
    expect(evaluateCondition(predicate('absent', 'empty'), read)).toBe(false)
    expect(evaluateCondition(predicate('list', 'not-empty'), read)).toBe(true)
    expect(evaluateCondition(predicate('blank', 'not-empty'), read)).toBe(false)
  })

  test('filled and unfilled count false and zero as filled', () => {
    expect(evaluateCondition(predicate('off', 'filled'), read)).toBe(true)
    expect(evaluateCondition(predicate('zero', 'filled'), read)).toBe(true)
    expect(evaluateCondition(predicate('text', 'filled'), read)).toBe(true)
    expect(evaluateCondition(predicate('blank', 'filled'), read)).toBe(false)
    expect(evaluateCondition(predicate('none', 'filled'), read)).toBe(false)
    expect(evaluateCondition(predicate('nothing', 'filled'), read)).toBe(false)
    expect(evaluateCondition(predicate('absent', 'filled'), read)).toBe(false)
    expect(evaluateCondition(predicate('absent', 'unfilled'), read)).toBe(true)
    expect(evaluateCondition(predicate('off', 'unfilled'), read)).toBe(false)
  })
})

describe('evaluateCondition | comparisons', () => {
  const read = reader({
    status: 'placed',
    fallback: 'placed',
    estimate: 120,
    budget: 100,
    title: 'PO-1 urgent',
    tags: ['priority', 'express'],
    required: ['priority'],
    limit: 2,
    country: 'US',
    blocked: ['CA'],
    empty: null,
  })

  test('eq and neq compare a literal or a path without coercion', () => {
    expect(evaluateCondition(predicate('status', 'eq', { value: 'placed' }), read)).toBe(true)
    expect(evaluateCondition(predicate('status', 'eq', { path: 'fallback' }), read)).toBe(true)
    expect(evaluateCondition(predicate('estimate', 'eq', { value: '120' }), read)).toBe(false)
    expect(evaluateCondition(predicate('status', 'neq', { value: 'cancelled' }), read)).toBe(true)
    expect(evaluateCondition(predicate('absent', 'neq', { value: 'x' }), read)).toBe(true)
    expect(warn).not.toHaveBeenCalled()
  })

  test('ordered operations compare two numbers or two strings', () => {
    expect(evaluateCondition(predicate('estimate', 'gt', { path: 'budget' }), read)).toBe(true)
    expect(evaluateCondition(predicate('estimate', 'gte', { value: 120 }), read)).toBe(true)
    expect(evaluateCondition(predicate('estimate', 'lt', { value: 120 }), read)).toBe(false)
    expect(evaluateCondition(predicate('budget', 'lte', { path: 'estimate' }), read)).toBe(true)
    expect(evaluateCondition(predicate('status', 'gt', { value: 'draft' }), read)).toBe(true)
  })

  test('an unset side makes an ordered comparison false without a report', () => {
    expect(evaluateCondition(predicate('absent', 'gt', { value: 1 }), read)).toBe(false)
    expect(evaluateCondition(predicate('empty', 'lt', { value: 1 }), read)).toBe(false)
    expect(evaluateCondition(predicate('estimate', 'lt', { path: 'absent' }), read)).toBe(false)
    expect(warn).not.toHaveBeenCalled()
  })

  test('a wrong shape makes a comparison false and reports it once', () => {
    const mixed = predicate('estimate', 'gt', { value: '100' })
    expect(evaluateCondition(mixed, read)).toBe(false)
    expect(evaluateCondition(mixed, read)).toBe(false)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledWith(
      '[backlit] condition "gt" on "estimate" compared a number with a string; the predicate is false.'
    )
  })

  test('in and not-in test membership of the right array', () => {
    expect(evaluateCondition(predicate('country', 'in', { value: ['US', 'CA'] }), read)).toBe(true)
    expect(evaluateCondition(predicate('country', 'not-in', { path: 'blocked' }), read)).toBe(true)
    expect(evaluateCondition(predicate('country', 'in', { path: 'blocked' }), read)).toBe(false)
    expect(evaluateCondition(predicate('country', 'in', { value: 'US' }), read)).toBe(false)
    expect(warn).toHaveBeenCalledTimes(1)
  })

  test('text operations need a string on each side', () => {
    expect(evaluateCondition(predicate('title', 'text-contains', { value: 'urgent' }), read)).toBe(
      true
    )
    expect(evaluateCondition(predicate('title', 'text-starts-with', { value: 'PO-' }), read)).toBe(
      true
    )
    expect(evaluateCondition(predicate('title', 'text-ends-with', { path: 'status' }), read)).toBe(
      false
    )
    expect(evaluateCondition(predicate('estimate', 'text-contains', { value: '1' }), read)).toBe(
      false
    )
    expect(warn).toHaveBeenCalledTimes(1)
  })

  test('array operations test one member, any member, or every member', () => {
    expect(evaluateCondition(predicate('tags', 'array-contains', { value: 'express' }), read)).toBe(
      true
    )
    expect(
      evaluateCondition(predicate('tags', 'array-overlaps', { value: ['none', 'express'] }), read)
    ).toBe(true)
    expect(
      evaluateCondition(predicate('tags', 'array-contains-all', { path: 'required' }), read)
    ).toBe(true)
    expect(
      evaluateCondition(predicate('tags', 'array-contains-all', { value: ['priority', 'x'] }), read)
    ).toBe(false)
    expect(evaluateCondition(predicate('title', 'array-contains', { value: 'PO' }), read)).toBe(
      false
    )
    expect(warn).toHaveBeenCalledTimes(1)
  })

  test('length operations read a string or array length against a number', () => {
    expect(evaluateCondition(predicate('tags', 'length-eq', { value: 2 }), read)).toBe(true)
    expect(evaluateCondition(predicate('title', 'length-gt', { value: 5 }), read)).toBe(true)
    expect(evaluateCondition(predicate('tags', 'length-gte', { path: 'limit' }), read)).toBe(true)
    expect(evaluateCondition(predicate('tags', 'length-lt', { value: 2 }), read)).toBe(false)
    expect(evaluateCondition(predicate('tags', 'length-lte', { value: 2 }), read)).toBe(true)
    expect(evaluateCondition(predicate('estimate', 'length-eq', { value: 3 }), read)).toBe(false)
    expect(warn).toHaveBeenCalledTimes(1)
  })
})

describe('evaluateCondition | groups', () => {
  const read = reader({ a: 1, b: 2 })
  const aIsOne = predicate('a', 'eq', { value: 1 })
  const bIsOne = predicate('b', 'eq', { value: 1 })

  test('all, any and none combine their members', () => {
    expect(evaluateCondition(group('all', aIsOne, bIsOne), read)).toBe(false)
    expect(evaluateCondition(group('any', aIsOne, bIsOne), read)).toBe(true)
    expect(evaluateCondition(group('none', bIsOne), read)).toBe(true)
    expect(evaluateCondition(group('none', aIsOne, bIsOne), read)).toBe(false)
  })

  test('nested groups keep their nesting', () => {
    const condition = group(
      'none',
      group('any', group('all', aIsOne, bIsOne), group('all', bIsOne))
    )
    expect(evaluateCondition(condition, read)).toBe(true)
  })

  test('a group stops at the member that decides it', () => {
    const exploding = (path: string) => {
      if (path === 'b') {
        throw new Error('read past the deciding member')
      }
      return 1
    }
    expect(evaluateCondition(group('any', aIsOne, bIsOne), exploding)).toBe(true)
    expect(
      evaluateCondition(group('all', predicate('a', 'eq', { value: 2 }), bIsOne), exploding)
    ).toBe(false)
  })
})

describe('evaluateCondition | quantifiers', () => {
  const isGift = predicate('isGift', 'eq', { value: true })
  const hasQuantity = predicate('quantity', 'gt', { value: 0 })

  test('some and every read each member as the root', () => {
    const read = reader({
      lines: [
        { quantity: 1, isGift: false },
        { quantity: 2, isGift: true },
      ],
    })
    expect(evaluateCondition(quantifier('lines', 'some', isGift), read)).toBe(true)
    expect(evaluateCondition(quantifier('lines', 'every', isGift), read)).toBe(false)
    expect(evaluateCondition(quantifier('lines', 'every', hasQuantity), read)).toBe(true)
  })

  test('an empty or unset array has no members', () => {
    for (const lines of [[], null, undefined]) {
      const read = reader({ lines })
      expect(evaluateCondition(quantifier('lines', 'some', isGift), read)).toBe(false)
      expect(evaluateCondition(quantifier('lines', 'every', isGift), read)).toBe(true)
    }
    expect(warn).not.toHaveBeenCalled()
  })

  test('a non-array value is a defect and makes the quantifier false', () => {
    const read = reader({ lines: 'many' })
    expect(evaluateCondition(quantifier('lines', 'every', isGift), read)).toBe(false)
    expect(warn).toHaveBeenCalledWith(
      '[backlit] condition "every" on "lines" expected an array, got a string; the predicate is false.'
    )
  })

  test('a none group around some negates it', () => {
    const read = reader({ lines: [{ isGift: false }] })
    expect(evaluateCondition(group('none', quantifier('lines', 'some', isGift)), read)).toBe(true)
  })
})

describe('collectConditionPaths', () => {
  test('collects the left path, a right path operand, and a quantifier array', () => {
    const condition = group(
      'all',
      predicate('estimate', 'lt', { path: 'budget' }),
      predicate('status', 'eq', { value: 'placed' }),
      predicate('estimate', 'filled'),
      quantifier('lines', 'some', predicate('isGift', 'eq', { value: true }))
    )
    expect(collectConditionPaths(condition)).toEqual(['estimate', 'budget', 'status', 'lines'])
  })

  test('prefixes every path with the scope', () => {
    const condition = predicate('quantity', 'gt', { path: 'minimum' })
    expect(collectConditionPaths(condition, 'lines.0')).toEqual([
      'lines.0.quantity',
      'lines.0.minimum',
    ])
  })
})
