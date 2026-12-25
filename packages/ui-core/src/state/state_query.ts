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
 */
export class StateQuery {
  readonly #root: Record<string, unknown>
  readonly #viewState: RawStateRecord
  readonly #embedStates: Record<string, RawStateRecord>

  constructor(search: string) {
    const raw = search.startsWith('?') ? search.slice(1) : search
    const parsed = raw === '' ? {} : (parseQuery(raw, PICOQUERY_OPTIONS) as Record<string, unknown>)

    this.#root = Object.assign(Object.create(null) as Record<string, unknown>, parsed)
    this.#viewState = this.#isRecord(parsed.v)
      ? Object.assign(Object.create(null) as RawStateRecord, parsed.v)
      : (Object.create(null) as RawStateRecord)
    this.#embedStates = Object.create(null) as Record<string, RawStateRecord>

    if (typeof parsed.e === 'object' && parsed.e !== null) {
      const normalizedEmbeds = Object.create(null) as Record<string, unknown>
      for (const [embedId, rawSlice] of Object.entries(parsed.e as Record<string, unknown>)) {
        normalizedEmbeds[embedId] = rawSlice
        if (this.#isRecord(rawSlice)) {
          this.#embedStates[embedId] = Object.assign(
            Object.create(null) as RawStateRecord,
            rawSlice
          )
        }
      }
      this.#root.e = normalizedEmbeds
    }
  }

  /** Return the view state record (`v[...]`), or `null` when empty. */
  viewState(): RawStateRecord | null {
    return Object.keys(this.#viewState).length > 0 ? this.#viewState : null
  }

  /** Return all embed state slices (`e[...]`) as a read-only map. */
  embedStates(): Readonly<Record<string, RawStateRecord>> {
    return this.#embedStates
  }

  /** Return one embed's state record (`e[embedId][...]`), or `null` when absent or empty. */
  embedState(embedId: string): RawStateRecord | null {
    const slice = Object.hasOwn(this.#embedStates, embedId) ? this.#embedStates[embedId] : undefined
    return slice !== undefined && Object.keys(slice).length > 0 ? slice : null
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

  /**
   * Return a new `StateQuery` with `key` updated (or pruned if empty) and any
   * `clearKeys` removed in the target scope (`null` for view `v`, or `embedId`
   * for `e[embedId]`).
   */
  updateScope(
    embedId: string | null,
    key: string,
    value: RawStateValue | undefined,
    clearKeys: readonly string[] = []
  ): StateQuery {
    const currentScope =
      embedId === null
        ? this.#viewState
        : Object.hasOwn(this.#embedStates, embedId)
          ? this.#embedStates[embedId]
          : undefined
    const removed = new Set(clearKeys)
    removed.add(key)
    const nextScope = this.#copyWithout(currentScope, removed)

    const pruned = this.#pruneValue(value)
    if (pruned !== undefined) {
      nextScope[key] = pruned
    }

    const nextRoot = Object.assign(Object.create(null) as Record<string, unknown>, this.#root)
    if (embedId === null) {
      if (Object.keys(nextScope).length > 0) {
        nextRoot.v = nextScope
      } else {
        delete nextRoot.v
      }
      return new StateQuery(this.#toPrefixedSearch(nextRoot))
    }

    const nextEmbeds = this.#copyWithout(this.#embedStates, new Set([embedId]))
    if (Object.keys(nextScope).length > 0) {
      nextEmbeds[embedId] = nextScope
    }
    if (Object.keys(nextEmbeds).length > 0) {
      nextRoot.e = nextEmbeds
    } else {
      delete nextRoot.e
    }
    return new StateQuery(this.#toPrefixedSearch(nextRoot))
  }

  /** Copy a record into a null-prototype object, skipping any key in `excluded`. */
  #copyWithout<Value>(
    source: Record<string, Value> | undefined,
    excluded: ReadonlySet<string>
  ): Record<string, Value> {
    const copy = Object.create(null) as Record<string, Value>
    if (source === undefined) {
      return copy
    }
    for (const [entryKey, entryValue] of Object.entries(source)) {
      if (!excluded.has(entryKey)) {
        copy[entryKey] = entryValue
      }
    }
    return copy
  }

  /** True when `value` is a non-null, non-array plain object. */
  #isRecord(value: unknown): value is RawStateRecord {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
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
      const nonEmpty = value.filter((item) => item !== '')
      return nonEmpty.length === 0 ? undefined : nonEmpty
    }
    const pruned = Object.create(null) as RawStateRecord
    for (const [entryKey, entryValue] of Object.entries(value)) {
      const next = this.#pruneValue(entryValue)
      if (next !== undefined) {
        pruned[entryKey] = next
      }
    }
    return Object.keys(pruned).length === 0 ? undefined : pruned
  }

  /** Format a record as `''` or `'?...'` with literal `[` and `]` brackets. */
  #toPrefixedSearch(value: Record<string, unknown>): string {
    const serialized = stringifyQuery(value, PICOQUERY_OPTIONS)
      .replaceAll('%5B', '[')
      .replaceAll('%5D', ']')
    return serialized === '' ? '' : `?${serialized}`
  }
}
