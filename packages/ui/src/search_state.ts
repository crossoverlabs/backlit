/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SearchParams, SearchValues } from '@backlit/contract'

/*
 * The built-in atom kinds' flags ([[0126]]), per keyword. The manifest
 * replaces this table the moment an extension kind ships; until then the
 * client holds the three built-ins.
 */
const DEPENDS_ON_RESULT = new Set(['p'])

/**
 * Removes the values of every result-dependent atom in the affected
 * boundary ([[0126]]). The caller is a control writing a result-defining
 * change — a filter, a sort — and folds this into the same write, so the
 * change and the removals land in one history entry.
 *
 * A zone write removes the dependent sub-objects under that zone's name. A
 * view-scope write refreshes the whole view, so it removes the dependent
 * groups whole. Removal is the reset: an absent key parses to the atom's
 * empty shape, so the state lands on the default — page one — and never on
 * a value the URL arrived with.
 */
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

export function dropDependentState(search: SearchParams, zone: string | undefined): SearchParams {
  const next: SearchParams = {}

  for (const [keyword, group] of Object.entries(search)) {
    if (!DEPENDS_ON_RESULT.has(keyword)) {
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
