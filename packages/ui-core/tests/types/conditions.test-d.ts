import { expectTypeOf, test } from 'vitest'
import type { Condition } from '@usebacklit/protocol'

import {
  collectConditionPaths,
  createDefectReporter,
  evaluateCondition,
  type DefectReporter,
  type EvaluateConditionOptions,
} from '../../src/main.ts'

test('gives the readers and the reporter of a condition', () => {
  expectTypeOf<EvaluateConditionOptions>().toEqualTypeOf<{
    read: (path: string) => unknown
    readIn: (member: unknown, path: string) => unknown
    onDefect: DefectReporter
  }>()
})

test('refuses options with no reporter', () => {
  const condition: Condition = { kind: 'condition-predicate', path: 'notes', op: 'filled' }
  const readers = { read: () => undefined, readIn: () => undefined }

  // @ts-expect-error the caller gives onDefect, so each defect has a place to go
  expectTypeOf(evaluateCondition).toBeCallableWith(condition, readers)
})

test('refuses options with no reader', () => {
  const condition: Condition = { kind: 'condition-predicate', path: 'notes', op: 'filled' }
  const reporter = { onDefect: createDefectReporter() }

  // @ts-expect-error the caller gives read and readIn
  expectTypeOf(evaluateCondition).toBeCallableWith(condition, reporter)
})

test('evaluates a condition with its options, and returns a boolean', () => {
  expectTypeOf(evaluateCondition).parameters.toEqualTypeOf<
    [condition: Condition, options: EvaluateConditionOptions]
  >()
  expectTypeOf(evaluateCondition).returns.toEqualTypeOf<boolean>()
})

test('accepts the readers of the form data and a reporter of the app', () => {
  const values: Record<string, unknown> = { status: 'paid' }
  const condition: Condition = {
    kind: 'condition-predicate',
    path: 'status',
    op: 'eq',
    right: { value: 'paid' },
  }

  expectTypeOf(evaluateCondition).toBeCallableWith(condition, {
    read: (path: string) => values[path],
    readIn: (member: unknown, path: string): unknown =>
      typeof member === 'object' && member !== null ? Reflect.get(member, path) : undefined,
    onDefect: () => {},
  })
})

test('refuses a value that is not a condition', () => {
  const options: EvaluateConditionOptions = {
    read: () => undefined,
    readIn: () => undefined,
    onDefect: createDefectReporter(),
  }

  // @ts-expect-error a condition has a kind
  expectTypeOf(evaluateCondition).toBeCallableWith({ path: 'status', op: 'eq' }, options)
  const between = { kind: 'condition-predicate', path: 'total', op: 'between' } as const
  // @ts-expect-error 'between' is not an operation of a predicate
  expectTypeOf(evaluateCondition).toBeCallableWith(between, options)
})

test('collects the paths of a condition as strings', () => {
  expectTypeOf(collectConditionPaths).parameters.toEqualTypeOf<[condition: Condition]>()
  expectTypeOf(collectConditionPaths).returns.toEqualTypeOf<string[]>()
})

test('refuses a value that is not a condition when it collects the paths', () => {
  // @ts-expect-error a condition has a kind
  expectTypeOf(collectConditionPaths).toBeCallableWith({ path: 'status' })
})
