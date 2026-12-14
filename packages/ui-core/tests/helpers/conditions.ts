import { get } from 'react-hook-form'
import type { Condition, ConditionOperand, ConditionPredicate } from '@usebacklit/protocol'
import type { ConditionCheckOptions, Defect } from '../../src/main.ts'

/**
 * The options of a check for a form that holds `data`. They read each path
 * with `get` of `react-hook-form`, as the forms runtime does. `defects` keeps
 * each defect that `onDefect` receives.
 */
export function formWith(data: Record<string, unknown>) {
  const defects: Defect[] = []
  const options = {
    values: data,
    get,
    onDefect: (defect: Defect) => {
      defects.push(defect)
    },
  } satisfies ConditionCheckOptions
  return { ...options, defects }
}

/** A form with one value in each value state: text, blank, zero, false, null, a list, and an empty list. */
export function formWithValueStates() {
  return formWith({
    text: 'a',
    blank: '',
    zero: 0,
    off: false,
    nothing: null,
    list: [1],
    none: [],
  })
}

/** An order form with values to compare: text, numbers, arrays, and a null. */
export function orderForm() {
  return formWith({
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
}

/** One row of a table of predicates: the left path, the operation, the right operand and the result. */
export type PredicateRow = {
  path: string
  op: ConditionPredicate['op']
  right?: ConditionOperand
  expected: boolean
}

/** A predicate with a literal or a path on the right, or none for a value-state operation. */
export function predicate(
  path: string,
  op: ConditionPredicate['op'],
  right?: ConditionOperand
): ConditionPredicate {
  return { kind: 'condition-predicate', path, op, ...(right && { right }) } as ConditionPredicate
}

/** A group of one or more conditions. */
export function group(
  op: 'all' | 'any' | 'none',
  first: Condition,
  ...rest: Condition[]
): Condition {
  return { kind: 'condition-group', op, conditions: [first, ...rest] }
}

/** A quantifier over the array at `path`. */
export function quantifier(path: string, op: 'some' | 'every', condition: Condition): Condition {
  return { kind: 'condition-quantifier', path, op, condition }
}
