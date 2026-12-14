import { get } from 'react-hook-form'
import { describe, expect, test } from 'vitest'
import type { Condition } from '@usebacklit/protocol'
import { ConditionCheck } from '../src/main.ts'
import {
  formWith,
  formWithValueStates,
  group,
  orderForm,
  predicate,
  quantifier,
  type PredicateRow,
} from './helpers/conditions.ts'

describe('ConditionCheck | value states', () => {
  test.each<PredicateRow>([
    { path: 'absent', op: 'missing', expected: true },
    { path: 'nothing', op: 'missing', expected: false },
    { path: 'blank', op: 'present', expected: true },
    { path: 'absent', op: 'present', expected: false },
    { path: 'nothing', op: 'null', expected: true },
    { path: 'absent', op: 'null', expected: false },
    { path: 'absent', op: 'not-null', expected: true },
    { path: 'nothing', op: 'not-null', expected: false },
    { path: 'blank', op: 'empty', expected: true },
    { path: 'none', op: 'empty', expected: true },
    { path: 'zero', op: 'empty', expected: false },
    { path: 'absent', op: 'empty', expected: false },
    { path: 'list', op: 'not-empty', expected: true },
    { path: 'blank', op: 'not-empty', expected: false },
    { path: 'off', op: 'filled', expected: true },
    { path: 'zero', op: 'filled', expected: true },
    { path: 'text', op: 'filled', expected: true },
    { path: 'blank', op: 'filled', expected: false },
    { path: 'none', op: 'filled', expected: false },
    { path: 'nothing', op: 'filled', expected: false },
    { path: 'absent', op: 'filled', expected: false },
    { path: 'absent', op: 'unfilled', expected: true },
    { path: 'off', op: 'unfilled', expected: false },
  ])('$op on "$path" is $expected', ({ path, op, right, expected }) => {
    const form = formWithValueStates()
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(expected)
  })
})

describe('ConditionCheck | equality', () => {
  test.each<PredicateRow>([
    { path: 'status', op: 'eq', right: { value: 'placed' }, expected: true },
    { path: 'status', op: 'eq', right: { path: 'fallback' }, expected: true },
    { path: 'estimate', op: 'eq', right: { value: '120' }, expected: false },
    { path: 'status', op: 'neq', right: { value: 'cancelled' }, expected: true },
    { path: 'status', op: 'neq', right: { path: 'fallback' }, expected: false },
  ])('$op on "$path" with $right is $expected', ({ path, op, right, expected }) => {
    const form = orderForm()
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(expected)
  })
})

describe('ConditionCheck | order', () => {
  test.each<PredicateRow>([
    { path: 'estimate', op: 'gt', right: { path: 'budget' }, expected: true },
    { path: 'status', op: 'gt', right: { value: 'draft' }, expected: true },
    { path: 'estimate', op: 'gt', right: { value: '100' }, expected: false },
    { path: 'estimate', op: 'gte', right: { value: 120 }, expected: true },
    { path: 'estimate', op: 'gte', right: { value: 121 }, expected: false },
    { path: 'estimate', op: 'lt', right: { value: 120 }, expected: false },
    { path: 'budget', op: 'lt', right: { value: 120 }, expected: true },
    { path: 'budget', op: 'lte', right: { path: 'estimate' }, expected: true },
    { path: 'estimate', op: 'lte', right: { path: 'budget' }, expected: false },
  ])('$op on "$path" with $right is $expected', ({ path, op, right, expected }) => {
    const form = orderForm()
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(expected)
  })

  test('a number compared with a string reports a defect', () => {
    const form = orderForm()
    new ConditionCheck(predicate('estimate', 'gt', { value: '100' })).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "gt" on "estimate" compared a number with a string; the predicate is false.',
      },
    ])
  })
})

describe('ConditionCheck | text', () => {
  test.each<PredicateRow>([
    { path: 'title', op: 'text-contains', right: { value: 'urgent' }, expected: true },
    { path: 'title', op: 'text-contains', right: { value: 'later' }, expected: false },
    { path: 'estimate', op: 'text-contains', right: { value: '1' }, expected: false },
    { path: 'title', op: 'text-starts-with', right: { value: 'PO-' }, expected: true },
    { path: 'title', op: 'text-starts-with', right: { value: 'urgent' }, expected: false },
    { path: 'title', op: 'text-ends-with', right: { value: 'urgent' }, expected: true },
    { path: 'title', op: 'text-ends-with', right: { path: 'status' }, expected: false },
  ])('$op on "$path" with $right is $expected', ({ path, op, right, expected }) => {
    const form = orderForm()
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(expected)
  })

  test('a text operation on a number reports a defect', () => {
    const form = orderForm()
    new ConditionCheck(predicate('estimate', 'text-contains', { value: '1' })).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "text-contains" on "estimate" compared a number with a string; the predicate is false.',
      },
    ])
  })
})

describe('ConditionCheck | arrays', () => {
  test.each<PredicateRow>([
    { path: 'country', op: 'in', right: { value: ['US', 'CA'] }, expected: true },
    { path: 'country', op: 'in', right: { path: 'blocked' }, expected: false },
    { path: 'country', op: 'in', right: { value: 'US' }, expected: false },
    { path: 'country', op: 'not-in', right: { path: 'blocked' }, expected: true },
    { path: 'country', op: 'not-in', right: { value: ['US'] }, expected: false },
    { path: 'tags', op: 'array-contains', right: { value: 'express' }, expected: true },
    { path: 'tags', op: 'array-contains', right: { value: 'gift' }, expected: false },
    { path: 'title', op: 'array-contains', right: { value: 'PO' }, expected: false },
    { path: 'tags', op: 'array-overlaps', right: { value: ['none', 'express'] }, expected: true },
    { path: 'tags', op: 'array-overlaps', right: { value: ['none'] }, expected: false },
    { path: 'tags', op: 'array-contains-all', right: { path: 'required' }, expected: true },
    {
      path: 'tags',
      op: 'array-contains-all',
      right: { value: ['priority', 'x'] },
      expected: false,
    },
    { path: 'title', op: 'array-contains-all', right: { path: 'required' }, expected: false },
  ])('$op on "$path" with $right is $expected', ({ path, op, right, expected }) => {
    const form = orderForm()
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(expected)
  })

  test('in with a string on the right reports a defect', () => {
    const form = orderForm()
    new ConditionCheck(predicate('country', 'in', { value: 'US' })).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "in" on "country" expected an array on the right, got a string; the predicate is false.',
      },
    ])
  })

  test('array-contains on a string reports a defect', () => {
    const form = orderForm()
    new ConditionCheck(predicate('title', 'array-contains', { value: 'PO' })).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "array-contains" on "title" expected an array on the left, got a string; the predicate is false.',
      },
    ])
  })

  test('array-contains-all on a string reports a defect', () => {
    const form = orderForm()
    new ConditionCheck(predicate('title', 'array-contains-all', { path: 'required' })).evaluate(
      form
    )
    expect(form.defects).toEqual([
      {
        message:
          'condition "array-contains-all" on "title" compared a string with a array; the predicate is false.',
      },
    ])
  })
})

describe('ConditionCheck | length', () => {
  test.each<PredicateRow>([
    { path: 'tags', op: 'length-eq', right: { value: 2 }, expected: true },
    { path: 'estimate', op: 'length-eq', right: { value: 3 }, expected: false },
    { path: 'title', op: 'length-gt', right: { value: 5 }, expected: true },
    { path: 'title', op: 'length-gt', right: { value: 11 }, expected: false },
    { path: 'tags', op: 'length-gte', right: { path: 'limit' }, expected: true },
    { path: 'tags', op: 'length-gte', right: { value: 3 }, expected: false },
    { path: 'tags', op: 'length-lt', right: { value: 2 }, expected: false },
    { path: 'tags', op: 'length-lt', right: { value: 3 }, expected: true },
    { path: 'tags', op: 'length-lte', right: { value: 2 }, expected: true },
    { path: 'tags', op: 'length-lte', right: { value: 1 }, expected: false },
  ])('$op on "$path" with $right is $expected', ({ path, op, right, expected }) => {
    const form = orderForm()
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(expected)
  })

  test('a length operation on a number reports a defect', () => {
    const form = orderForm()
    new ConditionCheck(predicate('estimate', 'length-eq', { value: 3 })).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "length-eq" on "estimate" compared the length of a number with a number; the predicate is false.',
      },
    ])
  })
})

describe('ConditionCheck | no value', () => {
  const noValues = [
    { state: 'missing', value: undefined },
    { state: 'null', value: null },
    { state: 'an empty string', value: '' },
    { state: 'an empty array', value: [] },
  ]
  const rows = noValues.flatMap(({ state, value }) => {
    const comparisons: Pick<PredicateRow, 'path' | 'op' | 'right'>[] = [
      { path: 'field', op: 'eq', right: { value: 'x' } },
      { path: 'field', op: 'neq', right: { value: 'x' } },
      { path: 'field', op: 'in', right: { value: ['x'] } },
      { path: 'field', op: 'not-in', right: { value: ['x'] } },
      { path: 'field', op: 'gt', right: { value: 1 } },
      { path: 'field', op: 'text-contains', right: { value: 'x' } },
      { path: 'field', op: 'array-contains', right: { value: 'x' } },
      { path: 'field', op: 'length-lt', right: { value: 5 } },
      { path: 'field', op: 'eq', right: { path: 'other' } },
      { path: 'filled', op: 'neq', right: { path: 'field' } },
      { path: 'filled', op: 'neq', right: { value } },
    ]
    return comparisons.map((comparison) => ({ ...comparison, state, value }))
  })

  test.each(rows)(
    '$op on "$path" with $right is false when the field is $state',
    ({ path, op, right, value }) => {
      const form = formWith({ field: value, other: value, filled: 'x' })
      expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(false)
    }
  )

  test.each(rows)(
    '$op on "$path" with $right reports no defect when the field is $state',
    ({ path, op, right, value }) => {
      const form = formWith({ field: value, other: value, filled: 'x' })
      new ConditionCheck(predicate(path, op, right)).evaluate(form)
      expect(form.defects).toEqual([])
    }
  )

  test.each<PredicateRow>([
    { path: 'off', op: 'eq', right: { value: false }, expected: true },
    { path: 'zero', op: 'lt', right: { value: 1 }, expected: true },
  ])(
    '$op on "$path" with $right reads false and zero as values',
    ({ path, op, right, expected }) => {
      const form = formWith({ off: false, zero: 0 })
      expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(expected)
    }
  )
})

describe('ConditionCheck | groups', () => {
  const aIsOne = predicate('a', 'eq', { value: 1 })
  const bIsOne = predicate('b', 'eq', { value: 1 })

  test.each<{
    op: 'all' | 'any' | 'none'
    members: [Condition, ...Condition[]]
    expected: boolean
  }>([
    { op: 'all', members: [aIsOne, bIsOne], expected: false },
    { op: 'any', members: [aIsOne, bIsOne], expected: true },
    { op: 'none', members: [bIsOne], expected: true },
    { op: 'none', members: [aIsOne, bIsOne], expected: false },
  ])('$op of $members.length members is $expected', ({ op, members, expected }) => {
    const form = formWith({ a: 1, b: 2 })
    expect(new ConditionCheck(group(op, ...members)).evaluate(form)).toBe(expected)
  })

  test('nested groups keep their nesting', () => {
    const form = formWith({ a: 1, b: 2 })
    const condition = group(
      'none',
      group('any', group('all', aIsOne, bIsOne), group('all', bIsOne))
    )
    expect(new ConditionCheck(condition).evaluate(form)).toBe(true)
  })

  test('a none group around a comparison is true while the field has no value', () => {
    const form = formWith({ channel: '' })
    const isPhone = predicate('channel', 'eq', { value: 'phone' })
    expect(new ConditionCheck(group('none', isPhone)).evaluate(form)).toBe(true)
  })

  test('a group stops at the member that decides it', () => {
    const form = formWith({ a: 1, b: 1 })
    const reads: string[] = []
    const options = {
      ...form,
      get: (source: unknown, path: string): unknown => {
        reads.push(path)
        return get(source, path)
      },
    }
    expect(new ConditionCheck(group('any', aIsOne, bIsOne)).evaluate(options)).toBe(true)
    expect(
      new ConditionCheck(group('all', predicate('a', 'eq', { value: 2 }), bIsOne)).evaluate(options)
    ).toBe(false)
    expect(reads).toEqual(['a', 'a'])
  })
})

describe('ConditionCheck | quantifiers', () => {
  const isGift = predicate('isGift', 'eq', { value: true })
  const hasQuantity = predicate('quantity', 'gt', { value: 0 })

  test.each<{ op: 'some' | 'every'; condition: Condition; expected: boolean }>([
    { op: 'some', condition: isGift, expected: true },
    { op: 'every', condition: isGift, expected: false },
    { op: 'every', condition: hasQuantity, expected: true },
  ])('$op reads each item as the root, and is $expected', ({ op, condition, expected }) => {
    const form = formWith({
      lines: [
        { quantity: 1, isGift: false },
        { quantity: 2, isGift: true },
      ],
    })
    expect(new ConditionCheck(quantifier('lines', op, condition)).evaluate(form)).toBe(expected)
  })

  test('a right path inside a quantifier reads the item', () => {
    const form = formWith({
      lines: [{ quantity: 2, minimum: 1 }],
      minimum: 5,
    })
    const aboveMinimum = predicate('quantity', 'gt', { path: 'minimum' })
    expect(new ConditionCheck(quantifier('lines', 'every', aboveMinimum)).evaluate(form)).toBe(true)
  })

  test('a group inside a quantifier reads each path inside one item', () => {
    const form = formWith({
      lines: [
        { quantity: 2, isGift: false },
        { quantity: 1, isGift: true },
      ],
      quantity: 5,
      isGift: true,
    })
    const bigGift = group('all', predicate('quantity', 'gt', { value: 1 }), isGift)
    expect(new ConditionCheck(quantifier('lines', 'some', bigGift)).evaluate(form)).toBe(false)
  })

  test('a quantifier inside a quantifier reads its array inside one item', () => {
    const form = formWith({
      orders: [{ lines: [{ isGift: false }] }, { lines: [{ isGift: true }] }],
      lines: [{ isGift: true }],
    })
    const hasGift = quantifier('lines', 'some', isGift)
    expect(new ConditionCheck(quantifier('orders', 'every', hasGift)).evaluate(form)).toBe(false)
    expect(new ConditionCheck(quantifier('orders', 'some', hasGift)).evaluate(form)).toBe(true)
  })

  test.each([{ lines: [] }, { lines: null }, { lines: undefined }])(
    'an array that is $lines makes some and every false',
    (data) => {
      const form = formWith(data)
      expect(new ConditionCheck(quantifier('lines', 'some', isGift)).evaluate(form)).toBe(false)
      expect(new ConditionCheck(quantifier('lines', 'every', isGift)).evaluate(form)).toBe(false)
      expect(form.defects).toEqual([])
    }
  )

  test('a value that is not an array makes the quantifier false', () => {
    const form = formWith({ lines: 'many' })
    expect(new ConditionCheck(quantifier('lines', 'every', isGift)).evaluate(form)).toBe(false)
  })

  test('a value that is not an array reports a defect', () => {
    const form = formWith({ lines: 'many' })
    new ConditionCheck(quantifier('lines', 'every', isGift)).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "every" on "lines" expected an array, got a string; the predicate is false.',
      },
    ])
  })

  test('a none group around some negates it', () => {
    const form = formWith({ lines: [{ isGift: false }] })
    expect(
      new ConditionCheck(group('none', quantifier('lines', 'some', isGift))).evaluate(form)
    ).toBe(true)
  })
})

describe('ConditionCheck | paths', () => {
  test('gives the left path, a right path operand, and a quantifier array', () => {
    const condition = group(
      'all',
      predicate('estimate', 'lt', { path: 'budget' }),
      predicate('status', 'eq', { value: 'placed' }),
      predicate('estimate', 'filled'),
      quantifier('lines', 'some', predicate('isGift', 'eq', { value: true }))
    )
    expect(new ConditionCheck(condition).paths()).toEqual(['estimate', 'budget', 'status', 'lines'])
  })
})
