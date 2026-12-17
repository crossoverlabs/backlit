/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/** Compare against a literal value or the value at another field path. */
export type ConditionOperand = { value: unknown } | { path: string }

/** Test the value at a form path, either directly or against a second value. */
export type ConditionPredicate =
  | {
      kind: 'condition-predicate'
      path: string
      op:
        | 'eq'
        | 'neq'
        | 'gt'
        | 'gte'
        | 'lt'
        | 'lte'
        | 'in'
        | 'not-in'
        | 'text-contains'
        | 'text-starts-with'
        | 'text-ends-with'
        | 'array-contains'
        | 'array-overlaps'
        | 'array-contains-all'
        | 'length-eq'
        | 'length-gt'
        | 'length-gte'
        | 'length-lt'
        | 'length-lte'
      right: ConditionOperand
    }
  | {
      kind: 'condition-predicate'
      path: string
      op:
        | 'missing'
        | 'present'
        | 'null'
        | 'not-null'
        | 'empty'
        | 'not-empty'
        | 'filled'
        | 'unfilled'
    }

/** Combine one or more conditions with `all`, `any` or `none`. */
export type ConditionGroup = {
  kind: 'condition-group'
  op: 'all' | 'any' | 'none'
  conditions: [Condition, ...Condition[]]
}

/** Test array items with `some` or `every`. Paths in the nested condition are relative to each item. */
export type ConditionQuantifier = {
  kind: 'condition-quantifier'
  path: string
  op: 'some' | 'every'
  condition: Condition
}

/** A single test, a group of conditions or a condition on array items. */
export type Condition = ConditionPredicate | ConditionGroup | ConditionQuantifier

/** An optional condition that controls whether a form block or field is visible. */
export type Revealed = {
  reveal?: Condition
}

/** An optional condition that controls whether a field is enabled. */
export type Enabled = {
  enable?: Condition
}

/** Fields can have separate conditions for visibility and editing. */
export type Conditioned = Revealed & Enabled
