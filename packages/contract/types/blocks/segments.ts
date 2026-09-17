/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Tone } from '../tone.ts'
import type { SelectFilter } from '../filters/main.ts'

/**
 * One select filter drawn as a row of buttons ([[0168]]): "All" first, then
 * the options, one pressed. It is the filters node with one filter and its
 * own kind. The address and the state identity are the bar's, so the block
 * writes the same value under the same keyword in the same namespace, and
 * the reset rules of [[0126]] apply unchanged.
 *
 * `counts`, `tones` and `labels` are keyed by option value, plus `all` for the
 * empty segment. All three are per-request data, which is why they ride on the
 * block and not on the declaration.
 */
export type SegmentsNode = {
  kind: 'segments'
  /** The resource the view belongs to, the first part of the address. */
  resource: string
  /** The name of the view the block was resolved under. */
  view: string
  /** The args the view was addressed with, in declared order ([[0094]]). */
  args?: string[]
  /**
   * The zone whose namespace the control writes to. Absent for the root
   * zone: the value then uses top-level query parameters, and a change
   * requests the complete view. Present, a change requests only that zone.
   */
  zone?: string
  /** The atom kind's root keyword the control writes under ([[0124]]). */
  keyword: string
  /** Whether a write through this control changes the result set ([[0126]]). */
  definesResult: boolean
  /** Whether this control's state is a position inside one result set ([[0126]]). */
  dependsOnResult: boolean
  /** The select filter the row draws. Its cardinality is one. */
  filter: SelectFilter
  /** A count beside a segment, keyed by option value or `all`. */
  counts?: Record<string, number>
  /**
   * The meaning of a count, keyed by option value or `all`; the theme picks
   * the colour ([[0053]]). It is what lets a segment's count read the way the
   * value reads everywhere else, so an "Active" count and an "Active" badge in
   * the table below it agree. A count with no tone reads neutral.
   */
  tones?: Record<string, Tone>
  /** A label in place of an option's, keyed by option value or `all`. */
  labels?: Record<string, string>
}
