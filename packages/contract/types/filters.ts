/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Cardinality } from './fields.ts'

/**
 * What every filter declares. Filters are not fields: a field describes a
 * value a record holds, a filter describes how a query narrows. The two
 * vocabularies differ at almost every kind — a boolean field has two states
 * while a toggle filter has three, a date input is one value while a date
 * filter is a range — so filters keep their own registry and share nothing
 * with `Fields` but the mechanism.
 */
export type FilterBase = {
  /** The key for the value in the owning zone's URL namespace. */
  name: string
  /** The label the control shows. */
  label: string
}

/** One choice a select filter offers. */
export type FilterOption = { value: string; label: string }

/** A free-text match. */
export type TextFilter = FilterBase & {
  kind: 'text'
}

/** A choice from declared options, one or many. */
export type SelectFilter = FilterBase & {
  kind: 'select'
  options: FilterOption[]
  cardinality?: Cardinality
}

/** A three-state control: yes, no, and not filtering. */
export type ToggleFilter = FilterBase & {
  kind: 'toggle'
}

/** A period between two dates, either end open. */
export type DateRangeFilter = FilterBase & {
  kind: 'date-range'
}

/** A named calendar unit to bucket by, from the declared units. */
export type PeriodFilter = FilterBase & {
  kind: 'period'
  units: ('week' | 'month' | 'quarter' | 'year')[]
}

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
  /** The declared filters, in the order their controls render. */
  filters: Filter[]
}
