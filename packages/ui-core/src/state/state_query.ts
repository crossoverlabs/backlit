/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RawStateRecord, RawStateValue } from '@usebacklit/protocol'
import { parse as parseQuery, stringify as stringifyQuery } from 'picoquery'

/**
 * Shared `picoquery` options matching `@usebacklit/foundation`'s bracket-nested,
 * repeated-key query format. `allowSparseArrays` preserves all-digit embed IDs
 * such as `e[1234567890][page]=3`.
 */
const PICOQUERY_OPTIONS = {
  nesting: true,
  nestingSyntax: 'index',
  arrayRepeat: true,
  arrayRepeatSyntax: 'repeat',
  allowSparseArrays: true,
} as const

/**
 * Immutable representation of Backlit URL state (`v[...]` and `e[embedId][...]`)
 * alongside foreign host query parameters.
 *
 * Parses and serializes directly through `picoquery`, writes literal brackets,
 * and prunes empty values and containers (`undefined`, `''`, `[]`, `{}`) on write.
 */
export class StateQuery {
  readonly #root: Record<string, unknown>
  readonly #viewState: RawStateRecord
  readonly #embedStates: Record<string, RawStateRecord>

  constructor(search: string) {
    const rawQuery = search.startsWith('?') ? search.slice(1) : search
    const parsed =
      rawQuery === ''
        ? (Object.create(null) as Record<string, unknown>)
        : (parseQuery(rawQuery, PICOQUERY_OPTIONS) as Record<string, unknown>)

    const root = Object.create(null) as Record<string, unknown>
    for (const [entryKey, entryValue] of Object.entries(parsed)) {
      root[entryKey] = entryValue
    }

    const viewState = Object.create(null) as RawStateRecord
    const isViewStateRecord =
      typeof parsed.v === 'object' && parsed.v !== null && !Array.isArray(parsed.v)
    if (isViewStateRecord) {
      for (const [entryKey, entryValue] of Object.entries(parsed.v as RawStateRecord)) {
        viewState[entryKey] = entryValue
      }
    }

    const embedStates = Object.create(null) as Record<string, RawStateRecord>
    const hasEmbedStateContainer = typeof parsed.e === 'object' && parsed.e !== null
    if (hasEmbedStateContainer) {
      const normalizedEmbedRoot = Object.create(null) as Record<string, unknown>
      for (const [embedId, rawSlice] of Object.entries(parsed.e as Record<string, unknown>)) {
        normalizedEmbedRoot[embedId] = rawSlice
        const isEmbedSliceRecord =
          typeof rawSlice === 'object' && rawSlice !== null && !Array.isArray(rawSlice)
        if (isEmbedSliceRecord) {
          const slice = Object.create(null) as RawStateRecord
          for (const [entryKey, entryValue] of Object.entries(rawSlice as RawStateRecord)) {
            slice[entryKey] = entryValue
          }
          embedStates[embedId] = slice
        }
      }
      root.e = normalizedEmbedRoot
    }

    this.#root = root
    this.#viewState = viewState
    this.#embedStates = embedStates
  }

  /** Read a raw value from the view scope (`v[key]`), or `undefined` when absent. */
  viewValue(key: string): RawStateValue | undefined {
    return Object.hasOwn(this.#viewState, key) ? this.#viewState[key] : undefined
  }

  /** Read a raw value from an embed scope (`e[embedId][key]`), or `undefined` when absent. */
  embedValue(embedId: string, key: string): RawStateValue | undefined {
    const slice = Object.hasOwn(this.#embedStates, embedId) ? this.#embedStates[embedId] : undefined
    return slice !== undefined && Object.hasOwn(slice, key) ? slice[key] : undefined
  }

  /** Canonical serialized representation of the `v` slice for query keying. */
  viewStateKey(): string {
    if (Object.keys(this.#viewState).length === 0) {
      return ''
    }
    return this.#stringifyLiteral(this.#sortRecord(this.#viewState))
  }

  /** Canonical serialized representation of one `e[embedId]` slice for query keying. */
  embedStateKey(embedId: string): string {
    const slice = Object.hasOwn(this.#embedStates, embedId) ? this.#embedStates[embedId] : undefined
    const isEmptySlice = slice === undefined || Object.keys(slice).length === 0
    if (isEmptySlice) {
      return ''
    }
    return this.#stringifyLiteral(this.#sortRecord(slice))
  }

  /** Serialize the full query string (including foreign host params) with literal brackets. */
  toSearch(): string {
    return this.#toPrefixedSearch(this.#root)
  }

  /** Serialize only Backlit `v` and `e` namespaces for `GET /views/...` (omitting foreign params). */
  toViewRequestSearch(): string {
    const payload = Object.create(null) as Record<string, unknown>
    if (Object.keys(this.#viewState).length > 0) {
      payload.v = this.#viewState
    }
    if (Object.keys(this.#embedStates).length > 0) {
      payload.e = this.#embedStates
    }
    return this.#toPrefixedSearch(payload)
  }

  /** Serialize only the Backlit `e` namespace for `GET /zones/...` (omitting `v` and foreign params). */
  toZoneRequestSearch(): string {
    if (Object.keys(this.#embedStates).length === 0) {
      return ''
    }
    return this.#toPrefixedSearch({ e: this.#embedStates })
  }

  /** Return a new `StateQuery` with `v[key]` updated (or pruned if empty). */
  withViewValue(key: string, value: RawStateValue | undefined): StateQuery {
    const nextView = Object.create(null) as RawStateRecord
    for (const [entryKey, entryValue] of Object.entries(this.#viewState)) {
      if (entryKey !== key) {
        nextView[entryKey] = entryValue
      }
    }
    const prunedValue = this.#pruneValue(value)
    if (prunedValue !== undefined) {
      nextView[key] = prunedValue
    }

    const nextRoot = Object.create(null) as Record<string, unknown>
    for (const [entryKey, entryValue] of Object.entries(this.#root)) {
      if (entryKey !== 'v') {
        nextRoot[entryKey] = entryValue
      }
    }
    if (Object.keys(nextView).length > 0) {
      nextRoot.v = nextView
    }
    return new StateQuery(this.#toPrefixedSearch(nextRoot))
  }

  /** Return a new `StateQuery` with every key in `keys` removed from `v`. */
  withoutViewKeys(keys: readonly string[]): StateQuery {
    if (keys.length === 0) {
      return this
    }
    const removed = new Set(keys)
    const nextView = Object.create(null) as RawStateRecord
    for (const [entryKey, entryValue] of Object.entries(this.#viewState)) {
      if (!removed.has(entryKey)) {
        nextView[entryKey] = entryValue
      }
    }

    const nextRoot = Object.create(null) as Record<string, unknown>
    for (const [entryKey, entryValue] of Object.entries(this.#root)) {
      if (entryKey !== 'v') {
        nextRoot[entryKey] = entryValue
      }
    }
    if (Object.keys(nextView).length > 0) {
      nextRoot.v = nextView
    }
    return new StateQuery(this.#toPrefixedSearch(nextRoot))
  }

  /** Return a new `StateQuery` with `e[embedId][key]` updated (or pruned if empty). */
  withEmbedValue(embedId: string, key: string, value: RawStateValue | undefined): StateQuery {
    const existingSlice = Object.hasOwn(this.#embedStates, embedId)
      ? this.#embedStates[embedId]
      : undefined
    const nextSlice = Object.create(null) as RawStateRecord
    if (existingSlice !== undefined) {
      for (const [entryKey, entryValue] of Object.entries(existingSlice)) {
        if (entryKey !== key) {
          nextSlice[entryKey] = entryValue
        }
      }
    }
    const prunedValue = this.#pruneValue(value)
    if (prunedValue !== undefined) {
      nextSlice[key] = prunedValue
    }

    const nextEmbeds = Object.create(null) as Record<string, RawStateRecord>
    for (const [entryEmbedId, entrySlice] of Object.entries(this.#embedStates)) {
      if (entryEmbedId !== embedId) {
        nextEmbeds[entryEmbedId] = entrySlice
      }
    }
    if (Object.keys(nextSlice).length > 0) {
      nextEmbeds[embedId] = nextSlice
    }

    const nextRoot = Object.create(null) as Record<string, unknown>
    for (const [entryKey, entryValue] of Object.entries(this.#root)) {
      if (entryKey !== 'e') {
        nextRoot[entryKey] = entryValue
      }
    }
    if (Object.keys(nextEmbeds).length > 0) {
      nextRoot.e = nextEmbeds
    }
    return new StateQuery(this.#toPrefixedSearch(nextRoot))
  }

  /** Return a new `StateQuery` with every key in `keys` removed from `e[embedId]`. */
  withoutEmbedKeys(embedId: string, keys: readonly string[]): StateQuery {
    const existingSlice = Object.hasOwn(this.#embedStates, embedId)
      ? this.#embedStates[embedId]
      : undefined
    const hasNothingToRemove = keys.length === 0 || existingSlice === undefined
    if (hasNothingToRemove) {
      return this
    }
    const removed = new Set(keys)
    const nextSlice = Object.create(null) as RawStateRecord
    for (const [entryKey, entryValue] of Object.entries(existingSlice)) {
      if (!removed.has(entryKey)) {
        nextSlice[entryKey] = entryValue
      }
    }

    const nextEmbeds = Object.create(null) as Record<string, RawStateRecord>
    for (const [entryEmbedId, entrySlice] of Object.entries(this.#embedStates)) {
      if (entryEmbedId !== embedId) {
        nextEmbeds[entryEmbedId] = entrySlice
      }
    }
    if (Object.keys(nextSlice).length > 0) {
      nextEmbeds[embedId] = nextSlice
    }

    const nextRoot = Object.create(null) as Record<string, unknown>
    for (const [entryKey, entryValue] of Object.entries(this.#root)) {
      if (entryKey !== 'e') {
        nextRoot[entryKey] = entryValue
      }
    }
    if (Object.keys(nextEmbeds).length > 0) {
      nextRoot.e = nextEmbeds
    }
    return new StateQuery(this.#toPrefixedSearch(nextRoot))
  }

  /** Drop empty values (`undefined`, `''`, `[]`, `{}`) recursively. */
  #pruneValue(value: RawStateValue | undefined): RawStateValue | undefined {
    if (value === undefined) {
      return undefined
    }
    if (typeof value === 'string') {
      return value === '' ? undefined : value
    }
    if (Array.isArray(value)) {
      const nonEmptyItems = value.filter((item) => item !== '')
      return nonEmptyItems.length === 0 ? undefined : nonEmptyItems
    }
    const prunedRecord = Object.create(null) as RawStateRecord
    for (const [entryKey, entryValue] of Object.entries(value)) {
      const prunedEntry = this.#pruneValue(entryValue)
      if (prunedEntry !== undefined) {
        prunedRecord[entryKey] = prunedEntry
      }
    }
    return Object.keys(prunedRecord).length === 0 ? undefined : prunedRecord
  }

  /** Return a record whose keys are ordered lexicographically at every nesting level. */
  #sortRecord(record: RawStateRecord): RawStateRecord {
    const sorted = Object.create(null) as RawStateRecord
    for (const entryKey of Object.keys(record).sort()) {
      const entryValue = record[entryKey]
      if (entryValue === undefined) {
        continue
      }
      const isNestedRecord = typeof entryValue === 'object' && !Array.isArray(entryValue)
      if (isNestedRecord) {
        sorted[entryKey] = this.#sortRecord(entryValue)
      } else {
        sorted[entryKey] = entryValue
      }
    }
    return sorted
  }

  /** Stringify a record through `picoquery` with literal `[` and `]` brackets. */
  #stringifyLiteral(value: Record<string, unknown>): string {
    return stringifyQuery(value, PICOQUERY_OPTIONS).replaceAll('%5B', '[').replaceAll('%5D', ']')
  }

  /** Format a record as `''` or `'?...'` with literal brackets. */
  #toPrefixedSearch(value: Record<string, unknown>): string {
    const serialized = this.#stringifyLiteral(value)
    return serialized === '' ? '' : `?${serialized}`
  }
}
