/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ConditionOperand, ConditionPredicate } from '@usebacklit/protocol'

import type { DefectReporter } from './defects/defect_reporters.ts'

/** What `ConditionCheck.evaluate` needs from its caller. */
export type ConditionCheckOptions = {
  /** The form values. They can have any shape. */
  values: unknown
  /**
   * Gives the value at `path` inside `source`. The check reads the form
   * values at the top level, and one array item inside a quantifier.
   */
  get: (source: unknown, path: string) => unknown
  /** Receives each defect. */
  onDefect: DefectReporter
}

/** A predicate that reads a right operand. */
export type Comparison = Extract<ConditionPredicate, { right: ConditionOperand }>

/** A predicate that reads only the state of its left path. */
export type ValueState = Exclude<ConditionPredicate, Comparison>

/** Reports a defect of the predicate under test, with the detail of the problem. */
export type ReportDetail = (detail: string) => void
