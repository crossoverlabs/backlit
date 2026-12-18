import { get } from 'react-hook-form'
import { describe, expect, test } from 'vitest'
import type { Condition } from '@usebacklit/protocol'
import { ConditionCheck } from '../src/main.ts'
import {
  createFormState,
  group,
  predicate,
  quantifier,
  type PredicateRow,
} from './helpers/conditions.ts'

describe('ConditionCheck | value states', () => {
  const valueStates = {
    text: 'a',
    blank: '',
    zero: 0,
    off: false,
    nothing: null,
    list: [1],
    none: [],
  }

  test.each<PredicateRow>([
    { path: 'absent', op: 'missing', shouldMatch: true },
    { path: 'nothing', op: 'missing', shouldMatch: false },
    { path: 'blank', op: 'present', shouldMatch: true },
    { path: 'absent', op: 'present', shouldMatch: false },
    { path: 'nothing', op: 'null', shouldMatch: true },
    { path: 'absent', op: 'null', shouldMatch: false },
    { path: 'absent', op: 'not-null', shouldMatch: true },
    { path: 'nothing', op: 'not-null', shouldMatch: false },
    { path: 'blank', op: 'empty', shouldMatch: true },
    { path: 'none', op: 'empty', shouldMatch: true },
    { path: 'zero', op: 'empty', shouldMatch: false },
    { path: 'absent', op: 'empty', shouldMatch: false },
    { path: 'list', op: 'not-empty', shouldMatch: true },
    { path: 'blank', op: 'not-empty', shouldMatch: false },
    { path: 'off', op: 'filled', shouldMatch: true },
    { path: 'zero', op: 'filled', shouldMatch: true },
    { path: 'text', op: 'filled', shouldMatch: true },
    { path: 'blank', op: 'filled', shouldMatch: false },
    { path: 'none', op: 'filled', shouldMatch: false },
    { path: 'nothing', op: 'filled', shouldMatch: false },
    { path: 'absent', op: 'filled', shouldMatch: false },
    { path: 'absent', op: 'unfilled', shouldMatch: true },
    { path: 'off', op: 'unfilled', shouldMatch: false },
  ])('$op on "$path" is $shouldMatch', ({ path, op, right, shouldMatch }) => {
    const form = createFormState(valueStates)
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(shouldMatch)
  })
})

describe('ConditionCheck | equality', () => {
  const data = { status: 'placed', fallback: 'placed', estimate: 120 }

  test.each<PredicateRow>([
    { path: 'status', op: 'eq', right: { value: 'placed' }, shouldMatch: true },
    { path: 'status', op: 'eq', right: { path: 'fallback' }, shouldMatch: true },
    { path: 'estimate', op: 'eq', right: { value: '120' }, shouldMatch: false },
    { path: 'status', op: 'neq', right: { value: 'cancelled' }, shouldMatch: true },
    { path: 'status', op: 'neq', right: { path: 'fallback' }, shouldMatch: false },
  ])('$op on "$path" with $right is $shouldMatch', ({ path, op, right, shouldMatch }) => {
    const form = createFormState(data)
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(shouldMatch)
  })
})

describe('ConditionCheck | order', () => {
  const data = { status: 'placed', estimate: 120, budget: 100 }

  test.each<PredicateRow>([
    { path: 'estimate', op: 'gt', right: { path: 'budget' }, shouldMatch: true },
    { path: 'status', op: 'gt', right: { value: 'draft' }, shouldMatch: true },
    { path: 'estimate', op: 'gt', right: { value: '100' }, shouldMatch: false },
    { path: 'estimate', op: 'gte', right: { value: 120 }, shouldMatch: true },
    { path: 'estimate', op: 'gte', right: { value: 121 }, shouldMatch: false },
    { path: 'estimate', op: 'lt', right: { value: 120 }, shouldMatch: false },
    { path: 'budget', op: 'lt', right: { value: 120 }, shouldMatch: true },
    { path: 'budget', op: 'lte', right: { path: 'estimate' }, shouldMatch: true },
    { path: 'estimate', op: 'lte', right: { path: 'budget' }, shouldMatch: false },
  ])('$op on "$path" with $right is $shouldMatch', ({ path, op, right, shouldMatch }) => {
    const form = createFormState(data)
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(shouldMatch)
  })

  test('a number compared with a string reports a defect', () => {
    const form = createFormState({ estimate: 120 })
    new ConditionCheck(predicate('estimate', 'gt', { value: '100' })).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "gt" on "estimate" expected two numbers or two strings, got a number and a string. This condition is false.',
      },
    ])
  })
})

describe('ConditionCheck | text', () => {
  const data = { title: 'PO-1 urgent', status: 'placed', estimate: 120 }

  test.each<PredicateRow>([
    { path: 'title', op: 'text-contains', right: { value: 'urgent' }, shouldMatch: true },
    { path: 'title', op: 'text-contains', right: { value: 'later' }, shouldMatch: false },
    { path: 'estimate', op: 'text-contains', right: { value: '1' }, shouldMatch: false },
    { path: 'title', op: 'text-starts-with', right: { value: 'PO-' }, shouldMatch: true },
    { path: 'title', op: 'text-starts-with', right: { value: 'urgent' }, shouldMatch: false },
    { path: 'title', op: 'text-ends-with', right: { value: 'urgent' }, shouldMatch: true },
    { path: 'title', op: 'text-ends-with', right: { path: 'status' }, shouldMatch: false },
  ])('$op on "$path" with $right is $shouldMatch', ({ path, op, right, shouldMatch }) => {
    const form = createFormState(data)
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(shouldMatch)
  })

  test('a text operation on a number reports a defect', () => {
    const form = createFormState({ estimate: 120 })
    new ConditionCheck(predicate('estimate', 'text-contains', { value: '1' })).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "text-contains" on "estimate" expected two strings, got a number and a string. This condition is false.',
      },
    ])
  })
})

describe('ConditionCheck | arrays', () => {
  const data = {
    country: 'US',
    blocked: ['CA'],
    tags: ['priority', 'express'],
    required: ['priority'],
    title: 'PO-1 urgent',
  }

  test.each<PredicateRow>([
    { path: 'country', op: 'in', right: { value: ['US', 'CA'] }, shouldMatch: true },
    { path: 'country', op: 'in', right: { path: 'blocked' }, shouldMatch: false },
    { path: 'country', op: 'in', right: { value: 'US' }, shouldMatch: false },
    { path: 'country', op: 'not-in', right: { path: 'blocked' }, shouldMatch: true },
    { path: 'country', op: 'not-in', right: { value: ['US'] }, shouldMatch: false },
    { path: 'tags', op: 'array-contains', right: { value: 'express' }, shouldMatch: true },
    { path: 'tags', op: 'array-contains', right: { value: 'gift' }, shouldMatch: false },
    { path: 'title', op: 'array-contains', right: { value: 'PO' }, shouldMatch: false },
    {
      path: 'tags',
      op: 'array-overlaps',
      right: { value: ['none', 'express'] },
      shouldMatch: true,
    },
    { path: 'tags', op: 'array-overlaps', right: { value: ['none'] }, shouldMatch: false },
    { path: 'tags', op: 'array-contains-all', right: { path: 'required' }, shouldMatch: true },
    {
      path: 'tags',
      op: 'array-contains-all',
      right: { value: ['priority', 'x'] },
      shouldMatch: false,
    },
    { path: 'title', op: 'array-contains-all', right: { path: 'required' }, shouldMatch: false },
  ])('$op on "$path" with $right is $shouldMatch', ({ path, op, right, shouldMatch }) => {
    const form = createFormState(data)
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(shouldMatch)
  })

  test('in with a string on the right reports a defect', () => {
    const form = createFormState({ country: 'US' })
    new ConditionCheck(predicate('country', 'in', { value: 'US' })).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "in" on "country" expected an array on the right, got a string. This condition is false.',
      },
    ])
  })

  test('array-contains on a string reports a defect', () => {
    const form = createFormState({ title: 'PO-1 urgent' })
    new ConditionCheck(predicate('title', 'array-contains', { value: 'PO' })).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "array-contains" on "title" expected an array on the left, got a string. This condition is false.',
      },
    ])
  })

  test('array-contains-all on a string reports a defect', () => {
    const form = createFormState({ title: 'PO-1 urgent', required: ['priority'] })
    new ConditionCheck(predicate('title', 'array-contains-all', { path: 'required' })).evaluate(
      form
    )
    expect(form.defects).toEqual([
      {
        message:
          'condition "array-contains-all" on "title" expected two arrays, got a string and an array. This condition is false.',
      },
    ])
  })
})

describe('ConditionCheck | length', () => {
  const data = {
    tags: ['priority', 'express'],
    title: 'PO-1 urgent',
    limit: 2,
    estimate: 120,
  }

  test.each<PredicateRow>([
    { path: 'tags', op: 'length-eq', right: { value: 2 }, shouldMatch: true },
    { path: 'estimate', op: 'length-eq', right: { value: 3 }, shouldMatch: false },
    { path: 'title', op: 'length-gt', right: { value: 5 }, shouldMatch: true },
    { path: 'title', op: 'length-gt', right: { value: 11 }, shouldMatch: false },
    { path: 'tags', op: 'length-gte', right: { path: 'limit' }, shouldMatch: true },
    { path: 'tags', op: 'length-gte', right: { value: 3 }, shouldMatch: false },
    { path: 'tags', op: 'length-lt', right: { value: 2 }, shouldMatch: false },
    { path: 'tags', op: 'length-lt', right: { value: 3 }, shouldMatch: true },
    { path: 'tags', op: 'length-lte', right: { value: 2 }, shouldMatch: true },
    { path: 'tags', op: 'length-lte', right: { value: 1 }, shouldMatch: false },
  ])('$op on "$path" with $right is $shouldMatch', ({ path, op, right, shouldMatch }) => {
    const form = createFormState(data)
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(shouldMatch)
  })

  test('a length operation on a number reports a defect', () => {
    const form = createFormState({ estimate: 120 })
    new ConditionCheck(predicate('estimate', 'length-eq', { value: 3 })).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "length-eq" on "estimate" expected a string or array on the left and a number on the right, got a number and a number. This condition is false.',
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
    '$op on "$path" with $right is false when at least one operand is $state',
    ({ path, op, right, value }) => {
      const form = createFormState({ field: value, other: value, filled: 'x' })
      expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(false)
    }
  )

  test.each(rows)(
    '$op on "$path" with $right reports no defect when at least one operand is $state',
    ({ path, op, right, value }) => {
      const form = createFormState({ field: value, other: value, filled: 'x' })
      new ConditionCheck(predicate(path, op, right)).evaluate(form)
      expect(form.defects).toEqual([])
    }
  )

  test.each<PredicateRow>([
    { path: 'off', op: 'eq', right: { value: false }, shouldMatch: true },
    { path: 'zero', op: 'lt', right: { value: 1 }, shouldMatch: true },
  ])('$op on "$path" with $right is $shouldMatch', ({ path, op, right, shouldMatch }) => {
    const form = createFormState({ off: false, zero: 0 })
    expect(new ConditionCheck(predicate(path, op, right)).evaluate(form)).toBe(shouldMatch)
  })
})

describe('ConditionCheck | groups', () => {
  const aIsOne = predicate('a', 'eq', { value: 1 })
  const bIsOne = predicate('b', 'eq', { value: 1 })

  test.each<{
    op: 'all' | 'any' | 'none'
    members: [Condition, ...Condition[]]
    shouldMatch: boolean
  }>([
    { op: 'all', members: [aIsOne, bIsOne], shouldMatch: false },
    { op: 'any', members: [aIsOne, bIsOne], shouldMatch: true },
    { op: 'none', members: [bIsOne], shouldMatch: true },
    { op: 'none', members: [aIsOne, bIsOne], shouldMatch: false },
  ])('$op of $members.length members is $shouldMatch', ({ op, members, shouldMatch }) => {
    const form = createFormState({ a: 1, b: 2 })
    expect(new ConditionCheck(group(op, ...members)).evaluate(form)).toBe(shouldMatch)
  })

  test('evaluates nested groups without flattening them', () => {
    const form = createFormState({ a: 1, b: 2 })
    const condition = group(
      'none',
      group('any', group('all', aIsOne, bIsOne), group('all', bIsOne))
    )
    expect(new ConditionCheck(condition).evaluate(form)).toBe(true)
  })

  test('a none group matches an unfilled field when its comparison is false', () => {
    const form = createFormState({ channel: '' })
    const phoneChannelPredicate = predicate('channel', 'eq', { value: 'phone' })
    expect(new ConditionCheck(group('none', phoneChannelPredicate)).evaluate(form)).toBe(true)
  })

  test.each<{
    op: 'any' | 'all'
    first: Condition
    shouldMatch: boolean
  }>([
    { op: 'any', first: aIsOne, shouldMatch: true },
    { op: 'all', first: predicate('a', 'eq', { value: 2 }), shouldMatch: false },
  ])(
    'an $op group stops evaluating after its first decisive member',
    ({ op, first, shouldMatch }) => {
      const form = createFormState({ a: 1, b: 1 })
      const reads: string[] = []
      const options = {
        ...form,
        get: (source: unknown, path: string): unknown => {
          reads.push(path)
          return get(source, path)
        },
      }

      expect(new ConditionCheck(group(op, first, bIsOne)).evaluate(options)).toBe(shouldMatch)
      expect(reads).toEqual(['a'])
    }
  )
})

describe('ConditionCheck | quantifiers', () => {
  const giftPredicate = predicate('isGift', 'eq', { value: true })
  const positiveQuantityPredicate = predicate('quantity', 'gt', { value: 0 })

  test.each<{ op: 'some' | 'every'; condition: Condition; shouldMatch: boolean }>([
    { op: 'some', condition: giftPredicate, shouldMatch: true },
    { op: 'every', condition: giftPredicate, shouldMatch: false },
    { op: 'every', condition: positiveQuantityPredicate, shouldMatch: true },
  ])('$op reads each item as the root, and is $shouldMatch', ({ op, condition, shouldMatch }) => {
    const form = createFormState({
      lines: [
        { quantity: 1, isGift: false },
        { quantity: 2, isGift: true },
      ],
    })
    expect(new ConditionCheck(quantifier('lines', op, condition)).evaluate(form)).toBe(shouldMatch)
  })

  test('a quantifier resolves the right operand path against the current item', () => {
    const form = createFormState({
      lines: [{ quantity: 2, minimum: 1 }],
      minimum: 5,
    })
    const aboveMinimum = predicate('quantity', 'gt', { path: 'minimum' })
    expect(new ConditionCheck(quantifier('lines', 'every', aboveMinimum)).evaluate(form)).toBe(true)
  })

  test('a group inside a quantifier resolves all paths against the same item', () => {
    const form = createFormState({
      lines: [
        { quantity: 2, isGift: false },
        { quantity: 1, isGift: true },
      ],
      quantity: 5,
      isGift: true,
    })
    const multipleUnitGiftCondition = group(
      'all',
      predicate('quantity', 'gt', { value: 1 }),
      giftPredicate
    )
    expect(
      new ConditionCheck(quantifier('lines', 'some', multipleUnitGiftCondition)).evaluate(form)
    ).toBe(false)
  })

  test.each<{ op: 'every' | 'some'; shouldMatch: boolean }>([
    { op: 'every', shouldMatch: false },
    { op: 'some', shouldMatch: true },
  ])(
    'a nested quantifier with $op reads its array from the current item and is $shouldMatch',
    ({ op, shouldMatch }) => {
      const form = createFormState({
        orders: [{ lines: [{ isGift: false }] }, { lines: [{ isGift: true }] }],
        lines: [{ isGift: true }],
      })
      const anyGiftCondition = quantifier('lines', 'some', giftPredicate)
      expect(new ConditionCheck(quantifier('orders', op, anyGiftCondition)).evaluate(form)).toBe(
        shouldMatch
      )
    }
  )

  const emptyArrayRows = (['some', 'every'] as const).flatMap((op) => [
    { op, state: 'an empty array', lines: [] },
    { op, state: 'null', lines: null },
    { op, state: 'undefined', lines: undefined },
  ])

  test.each(emptyArrayRows)('$op returns false when lines is $state', ({ op, lines }) => {
    const form = createFormState({ lines })
    expect(new ConditionCheck(quantifier('lines', op, giftPredicate)).evaluate(form)).toBe(false)
  })

  test.each(emptyArrayRows)('$op reports no defect when lines is $state', ({ op, lines }) => {
    const form = createFormState({ lines })
    new ConditionCheck(quantifier('lines', op, giftPredicate)).evaluate(form)
    expect(form.defects).toEqual([])
  })

  test('a quantifier returns false for a non-array value', () => {
    const form = createFormState({ lines: 'many' })
    expect(new ConditionCheck(quantifier('lines', 'every', giftPredicate)).evaluate(form)).toBe(
      false
    )
  })

  test('a quantifier reports a defect for a non-array value', () => {
    const form = createFormState({ lines: 'many' })
    new ConditionCheck(quantifier('lines', 'every', giftPredicate)).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "every" on "lines" expected an array, got a string. This condition is false.',
      },
    ])
  })

  test('a quantifier reports an object where it expects an array', () => {
    const form = createFormState({ lines: { isGift: true } })
    new ConditionCheck(quantifier('lines', 'some', giftPredicate)).evaluate(form)
    expect(form.defects).toEqual([
      {
        message:
          'condition "some" on "lines" expected an array, got an object. This condition is false.',
      },
    ])
  })

  test('a none group negates the result of some', () => {
    const form = createFormState({ lines: [{ isGift: false }] })
    expect(
      new ConditionCheck(group('none', quantifier('lines', 'some', giftPredicate))).evaluate(form)
    ).toBe(true)
  })
})

describe('ConditionCheck | pathsToWatch', () => {
  test('lists the left path, right operand path and quantifier array path', () => {
    const condition = group(
      'all',
      predicate('estimate', 'lt', { path: 'budget' }),
      predicate('status', 'eq', { value: 'placed' }),
      predicate('estimate', 'filled'),
      quantifier('lines', 'some', predicate('isGift', 'eq', { value: true }))
    )
    expect(new ConditionCheck(condition).pathsToWatch()).toEqual([
      'estimate',
      'budget',
      'status',
      'lines',
    ])
  })
})
