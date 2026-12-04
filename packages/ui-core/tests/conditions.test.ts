import { describe, expect, test } from 'vitest'
import { collectConditionPaths, evaluateCondition } from '../src/main.ts'
import {
  formWith,
  formWithValueStates,
  group,
  orderForm,
  predicate,
  quantifier,
} from './helpers/conditions.ts'

describe('evaluateCondition | value state', () => {
  test('missing and present read whether the path holds anything', () => {
    const { options } = formWithValueStates()
    expect(evaluateCondition(predicate('absent', 'missing'), options)).toBe(true)
    expect(evaluateCondition(predicate('nothing', 'missing'), options)).toBe(false)
    expect(evaluateCondition(predicate('blank', 'present'), options)).toBe(true)
    expect(evaluateCondition(predicate('absent', 'present'), options)).toBe(false)
  })

  test('null and not-null test the exact value', () => {
    const { options } = formWithValueStates()
    expect(evaluateCondition(predicate('nothing', 'null'), options)).toBe(true)
    expect(evaluateCondition(predicate('absent', 'null'), options)).toBe(false)
    expect(evaluateCondition(predicate('absent', 'not-null'), options)).toBe(true)
    expect(evaluateCondition(predicate('nothing', 'not-null'), options)).toBe(false)
  })

  test('empty and not-empty test an empty string or array', () => {
    const { options } = formWithValueStates()
    expect(evaluateCondition(predicate('blank', 'empty'), options)).toBe(true)
    expect(evaluateCondition(predicate('none', 'empty'), options)).toBe(true)
    expect(evaluateCondition(predicate('zero', 'empty'), options)).toBe(false)
    expect(evaluateCondition(predicate('absent', 'empty'), options)).toBe(false)
    expect(evaluateCondition(predicate('list', 'not-empty'), options)).toBe(true)
    expect(evaluateCondition(predicate('blank', 'not-empty'), options)).toBe(false)
  })

  test('filled and unfilled count false and zero as filled', () => {
    const { options } = formWithValueStates()
    expect(evaluateCondition(predicate('off', 'filled'), options)).toBe(true)
    expect(evaluateCondition(predicate('zero', 'filled'), options)).toBe(true)
    expect(evaluateCondition(predicate('text', 'filled'), options)).toBe(true)
    expect(evaluateCondition(predicate('blank', 'filled'), options)).toBe(false)
    expect(evaluateCondition(predicate('none', 'filled'), options)).toBe(false)
    expect(evaluateCondition(predicate('nothing', 'filled'), options)).toBe(false)
    expect(evaluateCondition(predicate('absent', 'filled'), options)).toBe(false)
    expect(evaluateCondition(predicate('absent', 'unfilled'), options)).toBe(true)
    expect(evaluateCondition(predicate('off', 'unfilled'), options)).toBe(false)
  })
})

describe('evaluateCondition | comparisons', () => {
  test('eq and neq compare a literal or a path without coercion', () => {
    const { options, defects } = orderForm()
    expect(evaluateCondition(predicate('status', 'eq', { value: 'placed' }), options)).toBe(true)
    expect(evaluateCondition(predicate('status', 'eq', { path: 'fallback' }), options)).toBe(true)
    expect(evaluateCondition(predicate('estimate', 'eq', { value: '120' }), options)).toBe(false)
    expect(evaluateCondition(predicate('status', 'neq', { value: 'cancelled' }), options)).toBe(
      true
    )
    expect(defects).toEqual([])
  })

  test('ordered operations compare two numbers or two strings', () => {
    const { options } = orderForm()
    expect(evaluateCondition(predicate('estimate', 'gt', { path: 'budget' }), options)).toBe(true)
    expect(evaluateCondition(predicate('estimate', 'gte', { value: 120 }), options)).toBe(true)
    expect(evaluateCondition(predicate('estimate', 'lt', { value: 120 }), options)).toBe(false)
    expect(evaluateCondition(predicate('budget', 'lte', { path: 'estimate' }), options)).toBe(true)
    expect(evaluateCondition(predicate('status', 'gt', { value: 'draft' }), options)).toBe(true)
  })

  test.each([
    { state: 'missing', value: undefined },
    { state: 'null', value: null },
    { state: 'an empty string', value: '' },
    { state: 'an empty array', value: [] },
  ])('a side that is $state makes each comparison false without a defect', ({ value }) => {
    const { options, defects } = formWith({ field: value, other: value, filled: 'x' })
    const comparisons = [
      predicate('field', 'eq', { value: 'x' }),
      predicate('field', 'neq', { value: 'x' }),
      predicate('field', 'in', { value: ['x'] }),
      predicate('field', 'not-in', { value: ['x'] }),
      predicate('field', 'gt', { value: 1 }),
      predicate('field', 'text-contains', { value: 'x' }),
      predicate('field', 'array-contains', { value: 'x' }),
      predicate('field', 'length-lt', { value: 5 }),
      predicate('field', 'eq', { path: 'other' }),
      predicate('filled', 'neq', { path: 'field' }),
      predicate('filled', 'neq', { value }),
    ]
    expect(comparisons.filter((comparison) => evaluateCondition(comparison, options))).toEqual([])
    expect(defects).toEqual([])
  })

  test('false and zero are values that a comparison reads', () => {
    const { options } = formWith({ off: false, zero: 0 })
    expect(evaluateCondition(predicate('off', 'eq', { value: false }), options)).toBe(true)
    expect(evaluateCondition(predicate('zero', 'lt', { value: 1 }), options)).toBe(true)
  })

  test('a wrong shape makes a comparison false and reports a defect', () => {
    const { options, defects } = orderForm()
    expect(evaluateCondition(predicate('estimate', 'gt', { value: '100' }), options)).toBe(false)
    expect(defects).toEqual([
      {
        message:
          'condition "gt" on "estimate" compared a number with a string; the predicate is false.',
      },
    ])
  })

  test('in and not-in test membership of the right array', () => {
    const { options, defects } = orderForm()
    expect(evaluateCondition(predicate('country', 'in', { value: ['US', 'CA'] }), options)).toBe(
      true
    )
    expect(evaluateCondition(predicate('country', 'not-in', { path: 'blocked' }), options)).toBe(
      true
    )
    expect(evaluateCondition(predicate('country', 'in', { path: 'blocked' }), options)).toBe(false)
    expect(evaluateCondition(predicate('country', 'in', { value: 'US' }), options)).toBe(false)
    expect(defects).toEqual([
      {
        message:
          'condition "in" on "country" expected an array on the right, got a string; the predicate is false.',
      },
    ])
  })

  test('text operations need a string on each side', () => {
    const { options, defects } = orderForm()
    expect(
      evaluateCondition(predicate('title', 'text-contains', { value: 'urgent' }), options)
    ).toBe(true)
    expect(
      evaluateCondition(predicate('title', 'text-starts-with', { value: 'PO-' }), options)
    ).toBe(true)
    expect(
      evaluateCondition(predicate('title', 'text-ends-with', { path: 'status' }), options)
    ).toBe(false)
    expect(evaluateCondition(predicate('estimate', 'text-contains', { value: '1' }), options)).toBe(
      false
    )
    expect(defects).toEqual([
      {
        message:
          'condition "text-contains" on "estimate" compared a number with a string; the predicate is false.',
      },
    ])
  })

  test('array operations test one member, any member, or every member', () => {
    const { options, defects } = orderForm()
    expect(
      evaluateCondition(predicate('tags', 'array-contains', { value: 'express' }), options)
    ).toBe(true)
    expect(
      evaluateCondition(
        predicate('tags', 'array-overlaps', { value: ['none', 'express'] }),
        options
      )
    ).toBe(true)
    expect(
      evaluateCondition(predicate('tags', 'array-contains-all', { path: 'required' }), options)
    ).toBe(true)
    expect(
      evaluateCondition(
        predicate('tags', 'array-contains-all', { value: ['priority', 'x'] }),
        options
      )
    ).toBe(false)
    expect(evaluateCondition(predicate('title', 'array-contains', { value: 'PO' }), options)).toBe(
      false
    )
    expect(defects).toEqual([
      {
        message:
          'condition "array-contains" on "title" expected an array on the left, got a string; the predicate is false.',
      },
    ])
  })

  test('length operations read a string or array length against a number', () => {
    const { options, defects } = orderForm()
    expect(evaluateCondition(predicate('tags', 'length-eq', { value: 2 }), options)).toBe(true)
    expect(evaluateCondition(predicate('title', 'length-gt', { value: 5 }), options)).toBe(true)
    expect(evaluateCondition(predicate('tags', 'length-gte', { path: 'limit' }), options)).toBe(
      true
    )
    expect(evaluateCondition(predicate('tags', 'length-lt', { value: 2 }), options)).toBe(false)
    expect(evaluateCondition(predicate('tags', 'length-lte', { value: 2 }), options)).toBe(true)
    expect(evaluateCondition(predicate('estimate', 'length-eq', { value: 3 }), options)).toBe(false)
    expect(defects).toEqual([
      {
        message:
          'condition "length-eq" on "estimate" compared the length of a number with a number; the predicate is false.',
      },
    ])
  })
})

describe('evaluateCondition | groups', () => {
  test('all, any and none combine their members', () => {
    const { options } = formWith({ a: 1, b: 2 })
    const aIsOne = predicate('a', 'eq', { value: 1 })
    const bIsOne = predicate('b', 'eq', { value: 1 })
    expect(evaluateCondition(group('all', aIsOne, bIsOne), options)).toBe(false)
    expect(evaluateCondition(group('any', aIsOne, bIsOne), options)).toBe(true)
    expect(evaluateCondition(group('none', bIsOne), options)).toBe(true)
    expect(evaluateCondition(group('none', aIsOne, bIsOne), options)).toBe(false)
  })

  test('nested groups keep their nesting', () => {
    const { options } = formWith({ a: 1, b: 2 })
    const aIsOne = predicate('a', 'eq', { value: 1 })
    const bIsOne = predicate('b', 'eq', { value: 1 })
    const condition = group(
      'none',
      group('any', group('all', aIsOne, bIsOne), group('all', bIsOne))
    )
    expect(evaluateCondition(condition, options)).toBe(true)
  })

  test('a none group around a comparison is true while the field has no value', () => {
    const { options } = formWith({ channel: '' })
    const isPhone = predicate('channel', 'eq', { value: 'phone' })
    expect(evaluateCondition(group('none', isPhone), options)).toBe(true)
  })

  test('a group stops at the member that decides it', () => {
    const { options } = formWith({})
    const reads: string[] = []
    const tracked = {
      ...options,
      read: (path: string) => {
        reads.push(path)
        return 1
      },
    }
    const aIsOne = predicate('a', 'eq', { value: 1 })
    const bIsOne = predicate('b', 'eq', { value: 1 })
    expect(evaluateCondition(group('any', aIsOne, bIsOne), tracked)).toBe(true)
    expect(
      evaluateCondition(group('all', predicate('a', 'eq', { value: 2 }), bIsOne), tracked)
    ).toBe(false)
    expect(reads).toEqual(['a', 'a'])
  })
})

describe('evaluateCondition | quantifiers', () => {
  test('some and every read each member as the root', () => {
    const { options } = formWith({
      lines: [
        { quantity: 1, isGift: false },
        { quantity: 2, isGift: true },
      ],
    })
    const isGift = predicate('isGift', 'eq', { value: true })
    const hasQuantity = predicate('quantity', 'gt', { value: 0 })
    expect(evaluateCondition(quantifier('lines', 'some', isGift), options)).toBe(true)
    expect(evaluateCondition(quantifier('lines', 'every', isGift), options)).toBe(false)
    expect(evaluateCondition(quantifier('lines', 'every', hasQuantity), options)).toBe(true)
  })

  test.each([{ lines: [] }, { lines: null }, { lines: undefined }])(
    'an array that is $lines makes some and every false',
    (data) => {
      const { options, defects } = formWith(data)
      const isGift = predicate('isGift', 'eq', { value: true })
      expect(evaluateCondition(quantifier('lines', 'some', isGift), options)).toBe(false)
      expect(evaluateCondition(quantifier('lines', 'every', isGift), options)).toBe(false)
      expect(defects).toEqual([])
    }
  )

  test('a non-array value is a defect and makes the quantifier false', () => {
    const { options, defects } = formWith({ lines: 'many' })
    const isGift = predicate('isGift', 'eq', { value: true })
    expect(evaluateCondition(quantifier('lines', 'every', isGift), options)).toBe(false)
    expect(defects).toEqual([
      {
        message:
          'condition "every" on "lines" expected an array, got a string; the predicate is false.',
      },
    ])
  })

  test('a none group around some negates it', () => {
    const { options } = formWith({ lines: [{ isGift: false }] })
    const isGift = predicate('isGift', 'eq', { value: true })
    expect(evaluateCondition(group('none', quantifier('lines', 'some', isGift)), options)).toBe(
      true
    )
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
})
