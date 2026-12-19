/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { QueryClient } from '@tanstack/react-query'
import type { BlockShape, Slot, ZoneNode } from '@usebacklit/protocol'

/**
 * Store zone content in the provider’s query cache. When a parent view or
 * zone refreshes, cancel requests for the zones its response will replace.
 */
export class ZoneCache {
  readonly #client: QueryClient
  readonly #fetches = new Map<string, { startedAtMilliseconds: number }>()
  readonly #listeners = new Set<() => void>()

  constructor(client: QueryClient) {
    this.#client = client
  }

  /** The query key of the zone with the ID `id`. */
  keyOf(id: string): readonly ['zone', string] {
    return ['zone', id]
  }

  /**
   * Records that a request of the zone `id` started now, and notifies
   * listeners. The returned function clears the record when that request ends,
   * leaving any newer request of the same zone intact.
   */
  startFetch(id: string): () => void {
    const entry = { startedAtMilliseconds: Date.now() }
    this.#fetches.set(id, entry)
    this.#notify()

    return () => {
      if (this.#fetches.get(id) !== entry) {
        return
      }
      this.#fetches.delete(id)
      this.#notify()
    }
  }

  /**
   * Subscribes `listener` to changes in the zone queries and in the running
   * zone requests. Returns a function that unsubscribes.
   */
  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener)
    const unsubscribeCache = this.#client.getQueryCache().subscribe(listener)

    return () => {
      this.#listeners.delete(listener)
      unsubscribeCache()
    }
  }

  /**
   * Subscribes `listener` to when zone requests start or end, and to query
   * data updates that can add or remove nested zones (skipping query creation
   * during render). Returns a function that unsubscribes.
   */
  subscribeToFetchesAndCacheWrites(listener: () => void): () => void {
    this.#listeners.add(listener)
    const unsubscribeCache = this.#client.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'success') {
        listener()
      }
    })
    return () => {
      this.#listeners.delete(listener)
      unsubscribeCache()
    }
  }

  /**
   * The IDs of the zones inside `content`, at any depth, whose last request
   * failed and that are not currently refreshing.
   */
  getFailedZoneIds(content: Slot): string[] {
    const failedZoneIds: string[] = []
    this.#visitAllZones(content, (zone) => {
      const state = this.#client.getQueryState(this.keyOf(zone.id))
      if (state !== undefined && state.status === 'error' && state.fetchStatus !== 'fetching') {
        failedZoneIds.push(zone.id)
      }
    })
    return failedZoneIds
  }

  /**
   * Return the start time of the oldest active zone request in this slot,
   * including nested zones. Return null when no requests are active.
   */
  getEarliestFetchStartMilliseconds(content: Slot): number | null {
    let earliestStartMilliseconds: number | null = null
    this.#visitAllZones(content, (zone) => {
      const entry = this.#fetches.get(zone.id)
      if (entry === undefined) {
        return
      }
      if (
        earliestStartMilliseconds === null ||
        entry.startedAtMilliseconds < earliestStartMilliseconds
      ) {
        earliestStartMilliseconds = entry.startedAtMilliseconds
      }
    })
    return earliestStartMilliseconds
  }

  /**
   * Cancel requests for zones at any depth that the new response will replace.
   * Return the parent request’s start time in milliseconds so we can detect
   * newer zone data.
   */
  async cancelChildZoneRequests(content: Slot | undefined): Promise<number> {
    const cancellationPromises: Promise<void>[] = []
    this.#visitAllZones(content ?? [], (zone) => {
      cancellationPromises.push(this.#client.cancelQueries({ queryKey: this.keyOf(zone.id) }))
    })
    await Promise.all(cancellationPromises)
    return Date.now()
  }

  /**
   * Cache nested zones from a view or zone response. Skip zones that are
   * still fetching or received new data after the parent request started.
   */
  cacheNestedZones(content: Slot, startedAtMilliseconds: number): void {
    this.#visitDirectZones(content, (zone) => {
      const key = this.keyOf(zone.id)
      const state = this.#client.getQueryState(key)
      const isFetchingOrUpdatedSinceStart =
        state !== undefined &&
        (state.fetchStatus === 'fetching' || state.dataUpdatedAt > startedAtMilliseconds)
      if (isFetchingOrUpdatedSinceStart) {
        return
      }
      this.#client.setQueryData(key, zone.slots.content)
      this.cacheNestedZones(zone.slots.content, startedAtMilliseconds)
    })
  }

  /** Notifies each listener of `startFetch` changes. */
  #notify(): void {
    for (const listener of this.#listeners) {
      listener()
    }
  }

  /** Walks every zone inside `slot` and inside each zone's cached or inline content, at any depth. */
  #visitAllZones(
    slot: Slot,
    visit: (zone: ZoneNode) => void,
    visitedZoneIds = new Set<string>()
  ): void {
    this.#visitDirectZones(slot, (zone) => {
      if (visitedZoneIds.has(zone.id)) {
        return
      }
      visitedZoneIds.add(zone.id)
      visit(zone)
      const nested = this.#client.getQueryData<Slot>(this.keyOf(zone.id)) ?? zone.slots.content
      this.#visitAllZones(nested, visit, visitedZoneIds)
    })
  }

  /** Calls `visit` for each zone in `slot`, and in the slots of its blocks. It does not go into a zone. */
  #visitDirectZones(slot: Slot, visit: (zone: ZoneNode) => void): void {
    for (const node of slot) {
      // oxlint-disable-next-line typescript/no-unnecessary-condition -- with no block declared, `Slot` holds only zones, but an app adds its blocks to `Blocks`, and they are not zones.
      if (node.kind === 'zone') {
        visit(node)
        continue
      }
      const block: BlockShape = node
      for (const nested of Object.values(block.slots ?? {})) {
        if (nested !== undefined) {
          this.#visitDirectZones(nested, visit)
        }
      }
    }
  }
}
