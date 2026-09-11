/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TextFilter } from './text.ts'
import type { SelectFilter } from './select.ts'
import type { ToggleFilter } from './toggle.ts'
import type { DateRangeFilter } from './date_range.ts'
import type { NumberRangeFilter } from './number_range.ts'
import type { PeriodFilter } from './period.ts'

export * from './base.ts'
export * from './text.ts'
export * from './select.ts'
export * from './toggle.ts'
export * from './date_range.ts'
export * from './number_range.ts'
export * from './period.ts'

/**
 * The registry of filter kinds, keyed by each kind's `kind` discriminant.
 * `Filter` is derived from it, so this interface — not a hand-written union —
 * is the one place the set of kinds is declared. It is augmented the same way
 * as `Fields` ([[0018]]):
 *
 * ```ts
 * declare module '@backlit/contract' {
 *   interface Filters {
 *     lookup: LookupFilter
 *   }
 * }
 * ```
 *
 * Each member's value must be a `FilterBase & { kind: '<key>' }` whose `kind`
 * literal equals its key, or it will not slot into the discriminated union.
 */
export interface Filters {
  'text': TextFilter
  'select': SelectFilter
  'toggle': ToggleFilter
  'date-range': DateRangeFilter
  'number-range': NumberRangeFilter
  'period': PeriodFilter
}

export type Filter = Filters[keyof Filters]

/**
 * One bar of filter controls. It is deliberately absent from the `Blocks`
 * registry, so it fits no content slot — a panel or a section holds it in a
 * dedicated `filters` slot, and nothing else can hold it at all.
 *
 * The node carries no state. The URL is the single source of filter state
 * ([[0023]]), and the client reads each control's current value from the URL
 * with the declared names. A value copied here would be read by nothing and
 * could disagree with the URL the moment the producer drops an invalid one.
 *
 * The address is complete on the node — the same reasoning as `ZoneNode`. A
 * control change must turn into a new request, and a node that cannot say
 * what it was resolved under cannot make one: the root bar has no enclosing
 * zone node, and no node reads its ancestors.
 */
export type FiltersNode = {
  kind: 'filters'
  /** The resource the view belongs to, the first part of the address. */
  resource: string
  /** The name of the view the bar was resolved under. */
  view: string
  /** The args the view was addressed with, in declared order ([[0094]]). */
  args?: string[]
  /**
   * The zone whose namespace the controls write to. Absent for the root
   * zone: values then use top-level query parameters, and a change requests
   * the complete view. Present, a change requests only that zone.
   */
  zone?: string
  /** The atom kind's root keyword the controls write under ([[0124]]). */
  keyword: string
  /** Whether a write through these controls changes the result set ([[0126]]). */
  definesResult: boolean
  /** Whether this bar's state is a position inside one result set ([[0126]]). */
  dependsOnResult: boolean
  /** The declared filters, in the order their controls render. */
  filters: Filter[]
}
