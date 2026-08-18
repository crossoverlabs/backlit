/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SearchParams, SearchValues } from '@backlit/contract'

/**
 * Reads one field's value out of a keyword's group ([[0124]]):
 * `search[keyword][zone][name]`, or `search[keyword][name]` at the view
 * scope. An absent value reads as an empty string. An array passes whole —
 * a many control edits the set.
 */
export function stateValueOf(
  search: SearchParams,
  keyword: string,
  zone: string | undefined,
  name: string
): string | string[] {
  const held = search[keyword]
  const group =
    typeof held === 'object' && !Array.isArray(held)
      ? zone === undefined
        ? held
        : held[zone]
      : undefined
  const value = typeof group === 'object' && !Array.isArray(group) ? group[name] : undefined

  return typeof value === 'string' || Array.isArray(value) ? value : ''
}

/** Whether a value states nothing: an empty string, or an empty set. */
export function holdsNothing(value: string | string[]): boolean {
  return value === '' || (Array.isArray(value) && value.length === 0)
}

/**
 * Writes one field's value into a keyword's group ([[0124]]):
 * `search[keyword][zone][name] = value`, or `search[keyword][name] = value`
 * at the view scope. A value that states nothing removes the key; a zone
 * sub-object left empty is removed whole, and so is the keyword's group.
 * Everything else in the state stays as it is.
 */
export function setStateValue(
  search: SearchParams,
  keyword: string,
  zone: string | undefined,
  name: string,
  value: string | string[]
): SearchParams {
  const held = search[keyword]
  const current = typeof held === 'object' && !Array.isArray(held) ? held : {}

  let group: Record<string, string | string[] | SearchValues>

  if (zone === undefined) {
    const { [name]: removed, ...rest } = current
    group = rest
    if (!holdsNothing(value)) {
      group[name] = value
    }
  } else {
    const scoped = current[zone]
    const { [name]: removed, ...sub } =
      typeof scoped === 'object' && !Array.isArray(scoped) ? scoped : {}

    if (!holdsNothing(value)) {
      sub[name] = value
    }

    const { [zone]: removedScope, ...rest } = current
    group = Object.keys(sub).length === 0 ? rest : { ...rest, [zone]: sub }
  }

  const { [keyword]: removedKeyword, ...rest } = search
  return Object.keys(group).length === 0 ? rest : { ...rest, [keyword]: group }
}

/**
 * Removes the values of every result-dependent atom in the affected
 * boundary ([[0126]]). The caller is a control writing a result-defining
 * change — a filter, a sort — and folds this into the same write, so the
 * change and the removals land in one history entry. The dependent
 * keywords come from the registered controls' own flags, so the client
 * never knows a kind by name.
 *
 * A zone write removes the dependent sub-objects under that zone's name. A
 * view-scope write refreshes the whole view, so it removes the dependent
 * groups whole. Removal is the reset: an absent key parses to the atom's
 * empty shape, so the state lands on the default — page one — and never on
 * a value the URL arrived with.
 */
export function dropDependentState(
  search: SearchParams,
  dependents: ReadonlySet<string>,
  zone: string | undefined
): SearchParams {
  const next: SearchParams = {}

  for (const [keyword, group] of Object.entries(search)) {
    if (!dependents.has(keyword)) {
      next[keyword] = group
      continue
    }

    if (zone === undefined) {
      continue
    }

    // An invalid scalar under a dependent keyword holds no zone sub-object,
    // so a zone write leaves it as it is.
    if (typeof group === 'string' || Array.isArray(group)) {
      next[keyword] = group
      continue
    }

    const { [zone]: removed, ...rest } = group
    if (Object.keys(rest).length > 0) {
      next[keyword] = rest
    }
  }

  return next
}

/**
 * Reads the current page out of the URL ([[0141]]), under the member's
 * keyword and scope. The value is transport data, so anything but a whole
 * number of one or more reads as page one — a shared link with a stale
 * value must still render the page.
 */
export function pageOf(
  search: SearchParams,
  keyword: string,
  zone: string | undefined,
  param: string
): number {
  const value = stateValueOf(search, keyword, zone, param)
  const page = typeof value === 'string' ? Number(value) : Number.NaN

  return Number.isInteger(page) && page >= 1 ? page : 1
}

/**
 * Reads the applied sort out of the URL ([[0141]]), under the member's
 * keyword and scope, with the same rules the server parses by ([[0125]]):
 * comma-separated columns in priority order, a `-` prefix for descending.
 * The value is transport data — a column outside the declared list drops,
 * an empty entry drops, and a column that appears twice keeps its first
 * entry, since one column cannot sort two ways.
 */
export function appliedSortOf(
  search: SearchParams,
  keyword: string,
  zone: string | undefined,
  param: string,
  columns: string[]
): { column: string; direction: 'asc' | 'desc' }[] {
  const value = stateValueOf(search, keyword, zone, param)

  if (typeof value !== 'string' || value === '') {
    return []
  }

  const declared = new Set(columns)
  const sorts: { column: string; direction: 'asc' | 'desc' }[] = []

  for (const entry of value.split(',')) {
    const descending = entry.startsWith('-')
    const column = descending ? entry.slice(1) : entry

    if (declared.has(column) && !sorts.some((sort) => sort.column === column)) {
      sorts.push({ column, direction: descending ? 'desc' : 'asc' })
    }
  }

  return sorts
}

/**
 * The sort value a header click writes ([[0142]]): the clicked column
 * cycles ascending, descending, cleared. A plain click replaces the whole
 * sort with the clicked column's next step. An extending click — Shift held
 * — cycles the column inside the list: the other columns keep their places,
 * a new column joins at the end, a cleared column leaves its place.
 */
export function nextSortValue(
  applied: { column: string; direction: 'asc' | 'desc' }[],
  column: string,
  extend: boolean
): string {
  const current = applied.find((sort) => sort.column === column)
  const next =
    current === undefined ? column : current.direction === 'asc' ? `-${column}` : undefined

  if (!extend) {
    return next ?? ''
  }

  const kept = applied
    .filter((sort) => sort.column !== column)
    .map((sort) => (sort.direction === 'desc' ? `-${sort.column}` : sort.column))

  if (next !== undefined) {
    const at = applied.findIndex((sort) => sort.column === column)
    kept.splice(at === -1 ? kept.length : at, 0, next)
  }

  return kept.join(',')
}
