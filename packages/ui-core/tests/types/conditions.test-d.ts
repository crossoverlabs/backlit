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

test('gives the form values, the reader of a path and the reporter of a check', () => {
  expectTypeOf<ConditionCheckOptions>().toEqualTypeOf<{
    values: unknown
    get: (source: unknown, path: string) => unknown
    onDefect: DefectReporter
  }>()
})

test('evaluates a condition with its options, and returns a boolean', () => {
  const check = new ConditionCheck(condition)

  expectTypeOf(check.evaluate).parameters.toEqualTypeOf<[options: ConditionCheckOptions]>()
  expectTypeOf(check.evaluate).returns.toEqualTypeOf<boolean>()
})

test('accepts the get of react-hook-form and form values of any shape', () => {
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

test('refuses options with no reporter', () => {
  const check = new ConditionCheck(condition)

  // @ts-expect-error the caller gives onDefect, so each defect has a place to go
  expectTypeOf(check.evaluate).toBeCallableWith({ values: {}, get })
})

test('refuses options with no reader of a path', () => {
  const check = new ConditionCheck(condition)

  // @ts-expect-error the caller gives get
  expectTypeOf(check.evaluate).toBeCallableWith({ values: {}, onDefect: createDefectReporter() })
})

test('refuses the two readers of the old options', () => {
  const check = new ConditionCheck(condition)

  expectTypeOf(check.evaluate).toBeCallableWith({
    // @ts-expect-error the caller gives values and get, not read and readIn
    read: (path: string) => path,
    readIn: (item: unknown, path: string) => get(item, path),
    onDefect: createDefectReporter(),
  })
})

test('refuses a reader of a path that does not take the source', () => {
  const check = new ConditionCheck(condition)

  expectTypeOf(check.evaluate).toBeCallableWith({
    values: {},
    // @ts-expect-error get takes the source first, then the path
    get: (path: number) => path,
    onDefect: createDefectReporter(),
  })
})

test('refuses a value that is not a condition', () => {
  // @ts-expect-error a condition has a kind
  expectTypeOf(ConditionCheck).toBeConstructibleWith({ path: 'status', op: 'eq' })
  const between = { kind: 'condition-predicate', path: 'total', op: 'between' } as const
  // @ts-expect-error 'between' is not an operation of a predicate
  expectTypeOf(ConditionCheck).toBeConstructibleWith(between)
})

test('gives the paths of a condition as strings', () => {
  const check = new ConditionCheck(condition)

  expectTypeOf(check.paths).parameters.toEqualTypeOf<[]>()
  expectTypeOf(check.paths).returns.toEqualTypeOf<string[]>()
})
