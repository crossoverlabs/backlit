import { get } from 'react-hook-form'
import { expectTypeOf, test } from 'vitest'
import type { Condition } from '@usebacklit/protocol'

import {
  ConditionCheck,
  createDefectReporter,
  type ConditionCheckOptions,
  type DefectReporter,
} from '../../src/main.ts'

const condition: Condition = {
  kind: 'condition-predicate',
  path: 'status',
  op: 'eq',
  right: { value: 'paid' },
}

test('accepts form values, a path reader and a defect reporter', () => {
  expectTypeOf<ConditionCheckOptions>().toEqualTypeOf<{
    values: unknown
    get: (source: unknown, path: string) => unknown
    onDefect: DefectReporter
  }>()
})

test('evaluate takes ConditionCheckOptions and returns a boolean', () => {
  const check = new ConditionCheck(condition)

  expectTypeOf(check.evaluate).parameters.toEqualTypeOf<[options: ConditionCheckOptions]>()
  expectTypeOf(check.evaluate).returns.toEqualTypeOf<boolean>()
})

test('accepts React Hook Form’s get for an object and a custom reader for undefined', () => {
  const check = new ConditionCheck(condition)

  expectTypeOf(check.evaluate).toBeCallableWith({
    values: { status: 'paid' },
    get,
    onDefect: createDefectReporter(),
  })
  expectTypeOf(check.evaluate).toBeCallableWith({
    values: undefined,
    get: (source: unknown, path: string): unknown =>
      typeof source === 'object' && source !== null ? Reflect.get(source, path) : undefined,
    onDefect: () => {},
  })
})

test('requires a defect reporter', () => {
  const check = new ConditionCheck(condition)

  // @ts-expect-error the caller gives onDefect, so each defect has a place to go
  expectTypeOf(check.evaluate).toBeCallableWith({ values: {}, get })
})

test('requires a path reader', () => {
  const check = new ConditionCheck(condition)

  // @ts-expect-error the caller gives get
  expectTypeOf(check.evaluate).toBeCallableWith({ values: {}, onDefect: createDefectReporter() })
})

test('rejects the two legacy path readers', () => {
  const check = new ConditionCheck(condition)

  expectTypeOf(check.evaluate).toBeCallableWith({
    // @ts-expect-error the caller gives values and get, not read and readIn
    read: (path: string) => path,
    readIn: (item: unknown, path: string) => get(item, path),
    onDefect: createDefectReporter(),
  })
})

test('rejects a path reader that requires a numeric source', () => {
  const check = new ConditionCheck(condition)

  expectTypeOf(check.evaluate).toBeCallableWith({
    values: {},
    // @ts-expect-error get must accept an unknown source
    get: (source: number) => source,
    onDefect: createDefectReporter(),
  })
})

test('rejects a value that is not a condition', () => {
  // @ts-expect-error a condition has a kind
  expectTypeOf(ConditionCheck).toBeConstructibleWith({ path: 'status', op: 'eq' })
  const between = { kind: 'condition-predicate', path: 'total', op: 'between' } as const
  // @ts-expect-error 'between' is not an operation of a predicate
  expectTypeOf(ConditionCheck).toBeConstructibleWith(between)
})

test('returns condition paths as strings', () => {
  const check = new ConditionCheck(condition)

  expectTypeOf(check.pathsToWatch).parameters.toEqualTypeOf<[]>()
  expectTypeOf(check.pathsToWatch).returns.toEqualTypeOf<string[]>()
})
