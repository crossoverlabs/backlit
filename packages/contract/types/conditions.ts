/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/** The two sources a predicate can read on its right side ([[0149]]). */
export type ConditionOperand = { value: unknown } | { path: string }

/** One test against a path in current form data ([[0145]], [[0149]]). */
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
        'missing' | 'present' | 'null' | 'not-null' | 'empty' | 'not-empty' | 'filled' | 'unfilled'
    }

/** A recursive Boolean group with at least one child ([[0149]]). */
export type ConditionGroup = {
  kind: 'condition-group'
  op: 'all' | 'any' | 'none'
  conditions: [Condition, ...Condition[]]
}

/** A test applied to members of an array, with row-relative child paths. */
export type ConditionQuantifier = {
  kind: 'condition-quantifier'
  path: string
  op: 'some' | 'every'
  condition: Condition
}

/** The complete recursive condition protocol family ([[0149]]). */
export type Condition = ConditionPredicate | ConditionGroup | ConditionQuantifier

/** The reveal condition a block or field inside a form can carry ([[0150]]). */
export type Revealed = {
  reveal?: Condition
}

/** The enable condition a field can carry ([[0152]]). Only a field can be disabled. */
export type Enabled = {
  enable?: Condition
}

/** Both conditions, carried by a field. */
export type Conditioned = Revealed & Enabled
