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
 * Thin wrapper around `picoquery` for reading and writing Backlit's `v[...]`
 * and `e[embedId][...]` URL namespaces while preserving foreign host params.
 */
export class StateQuery {
  readonly #root: Record<string, unknown>

  /** Parse a raw query string (`''` or `'?...'`) into a `StateQuery`. */
  static parse(search: string): StateQuery {
    const raw = search.startsWith('?') ? search.slice(1) : search
    const root = raw === '' ? {} : (parseQuery(raw, PICOQUERY_OPTIONS) as Record<string, unknown>)

    /**
     * `allowSparseArrays` parses all-digit embed IDs (`e[1234567890][page]=3`)
     * into a sparse Array, which `picoquery.stringify` would serialize as
     * repeated `e=` instead of `e[id][...]`. Normalize to a plain object.
     */
    if (Array.isArray(root.e)) {
      root.e = Object.fromEntries(Object.entries(root.e))
    }

    return new StateQuery(root)
  }

  constructor(root: Record<string, unknown>) {
    this.#root = root
  }

  /** Return the view state record (`v[...]`), or `null` when absent. */
  viewState(): RawStateRecord | null {
    return this.#asRecord(this.#root.v)
  }

  /** Return all valid embed state slices (`e[...]`), ignoring non-record entries like `e[id]=foo`. */
  embedStates(): Readonly<Record<string, RawStateRecord>> {
    const embeds = this.#asRecord(this.#root.e)
    if (embeds === null) {
      return {}
    }
    return Object.fromEntries(
      Object.entries(embeds).filter(([, slice]) => this.#asRecord(slice) !== null)
    ) as Record<string, RawStateRecord>
  }

  /** Return one embed's state record (`e[embedId][...]`), or `null` when absent. */
  embedState(embedId: string): RawStateRecord | null {
    const embeds = this.#asRecord(this.#root.e)
    if (embeds === null || !Object.hasOwn(embeds, embedId)) {
      return null
    }
    return this.#asRecord(embeds[embedId])
  }

  /** Read a raw value from the active scope (`null` for `v`, or `embedId` for `e[embedId]`). */
  readValue(embedId: string | null, key: string): RawStateValue | undefined {
    const scope = embedId === null ? this.viewState() : this.embedState(embedId)
    return scope !== null && Object.hasOwn(scope, key) ? scope[key] : undefined
  }

  /** Serialize only Backlit `v` and `e` namespaces for `GET /views/...`. */
  toViewRequestSearch(): string {
    return this.#stringify({
      v: this.viewState() ?? undefined,
      e: this.embedStates(),
    })
  }

  /** Serialize only Backlit `e` namespace for `GET /zones/...`. */
  toZoneRequestSearch(): string {
    return this.#stringify({ e: this.embedStates() })
  }

  /**
   * Return the full query string (including foreign host params) with `key`
   * updated and any `clearKeys` removed in the target scope (`null` for `v`,
   * or `embedId` for `e[embedId]`). `picoquery.stringify` drops `undefined`,
   * `{}`, and `[]` automatically; empty strings are stripped first.
   */
  toSearchWith(
    embedId: string | null,
    key: string,
    value: RawStateValue | undefined,
    clearKeys: readonly string[] = []
  ): string {
    const stripped = this.#stripEmptyStrings(value)
    const excluded = new Set(stripped === undefined ? [...clearKeys, key] : clearKeys)
    const currentScope = embedId === null ? this.viewState() : this.embedState(embedId)
    const nextScope: RawStateRecord = Object.fromEntries(
      Object.entries(currentScope ?? {}).filter(([entryKey]) => !excluded.has(entryKey))
    )
    if (stripped !== undefined) {
      nextScope[key] = stripped
    }

    if (embedId === null) {
      return this.#stringify({ ...this.#root, v: nextScope })
    }
    return this.#stringify({
      ...this.#root,
      e: { ...this.embedStates(), [embedId]: nextScope },
    })
  }

  #asRecord(value: unknown): RawStateRecord | null {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return null
    }
    return value as RawStateRecord
  }

  #stripEmptyStrings(value: RawStateValue | undefined): RawStateValue | undefined {
    if (value === undefined || value === '') {
      return undefined
    }
    if (typeof value === 'string') {
      return value
    }
    if (Array.isArray(value)) {
      return value.filter((item) => item !== '')
    }
    return Object.fromEntries(
      Object.entries(value)
        .map(([entryKey, entryValue]) => [entryKey, this.#stripEmptyStrings(entryValue)] as const)
        .filter(([, entryValue]) => entryValue !== undefined)
    ) as RawStateRecord
  }

  #stringify(value: Record<string, unknown>): string {
    const serialized = stringifyQuery(value, PICOQUERY_OPTIONS)
      .replaceAll('%5B', '[')
      .replaceAll('%5D', ']')
    return serialized === '' ? '' : `?${serialized}`
  }
}
