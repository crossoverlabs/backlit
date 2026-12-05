/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TO_NODE, VALUE_FOR } from '../symbols.ts'

/**
 * Reports a value that could not be sent, and returns `undefined` so the
 * caller can return it in the same statement. Where the defect goes, and
 * what to do about it — throw, warn, or collect — are the reporter's.
 *
 * @example
 * ```ts
 * const report: ReportDefect = (reason) => {
 *   console.warn(reason)
 *   return undefined
 * }
 * ```
 */
export type ReportDefect = (reason: string) => undefined

/**
 * A builder with no slots. There is nothing to fetch or await before the
 * node exists, so the builder hands it back synchronously. Fields work this
 * way — they hold data, not other builders.
 */
export interface Nodeable<T> {
  [TO_NODE](): T

  /**
   * Builds the per-record half, when the builder has members that travel
   * with the data. The consumer calls it once per record, handing back the
   * node it built once through `TO_NODE`; undefined means the builder
   * declined the record. A builder whose node is complete on its own does
   * not define it.
   *
   * The record and options are `never` here so each builder declares its
   * own shapes; a consumer holding the concrete builder calls with them.
   */
  [VALUE_FOR]?(record: never, node: T, report: ReportDefect, options?: never): unknown
}
