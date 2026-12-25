/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Query } from '@tanstack/react-query'
import type { RawStateRecord, ZoneAddress } from '@usebacklit/protocol'

/**
 * Normalizes a `ZoneAddress` and owns the TanStack Query key hierarchy and
 * matching rules shared by `useView`, `useZone`, `ZoneScope`, and `useRefresh`.
 *
 * Treats omitted `args` and `args: []` identically so a zone matches
 * regardless of whether the server or caller omitted empty arguments.
 */
export class ZoneQueryAddress {
  /** Root query key prefix shared by every mounted zone query. */
  static readonly rootQueryKey: readonly string[] = ['zone']

  /** Append a mounted zone's embed ID to its enclosing scope prefix. */
  static scopePrefix(parentPrefix: readonly string[], embedId: string): readonly string[] {
    return [...parentPrefix, embedId]
  }

  /**
   * Return true when `entry` belongs to `scopePrefix` and is nested deeper
   * than `zoneQueryKey` itself.
   */
  static isDescendantQuery(
    entry: Query,
    scopePrefix: readonly string[],
    zoneQueryKey: readonly unknown[]
  ): boolean {
    if (entry.queryKey.length <= zoneQueryKey.length) {
      return false
    }

    return scopePrefix.every((segment, index) => entry.queryKey[index] === segment)
  }

  readonly #resource: string
  readonly #zone: string
  readonly #args: readonly string[]

  constructor(address: ZoneAddress) {
    this.#resource = address.resource
    this.#zone = address.zone
    this.#args = address.args ?? []
  }

  /** Percent-encode resource, zone, and args into one unambiguous query key segment. */
  toSegment(): string {
    return [this.#resource, this.#zone, ...this.#args].map(encodeURIComponent).join('/')
  }

  /** Build the full query key for a zone under its mounted scope prefix and embed state. */
  toQueryKey(
    scopePrefix: readonly string[],
    embedState: RawStateRecord | null
  ): readonly unknown[] {
    return [...scopePrefix, this.toSegment(), embedState]
  }

  /**
   * Return true when `other` is a `ZoneAddress` with the same `resource`,
   * `zone`, and normalized `args`.
   */
  matches(other: unknown): boolean {
    const isRecord = typeof other === 'object' && other !== null && !Array.isArray(other)
    if (!isRecord) {
      return false
    }

    const candidate = other as Partial<ZoneAddress>
    const hasMatchingResourceAndZone =
      candidate.resource === this.#resource && candidate.zone === this.#zone
    if (!hasMatchingResourceAndZone) {
      return false
    }

    const hasValidArgs = candidate.args === undefined || Array.isArray(candidate.args)
    if (!hasValidArgs) {
      return false
    }

    const candidateArgs = candidate.args ?? []
    if (candidateArgs.length !== this.#args.length) {
      return false
    }

    return this.#args.every((arg, index) => candidateArgs[index] === arg)
  }
}
