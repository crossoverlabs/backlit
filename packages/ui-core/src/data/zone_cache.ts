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
 * The content of each zone of the pages, in the query client of one
 * `DataProvider`. The response of a view or a zone replaces the content of
 * its nested zones, so a request of a parent cancels their requests when it
 * starts, and gives them its content when it comes.
 */
export class ZoneCache {
  readonly #client: QueryClient
  readonly #fetches = new Map<string, { startedAt: number }>()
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
    const entry = { startedAt: Date.now() }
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
  subscribeFetches(listener: () => void): () => void {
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
  failedIn(content: Slot): string[] {
    const failed: string[] = []
    const seen = new Set<string>()
    this.#walkAllZones(content, (zone) => {
      if (seen.has(zone.id)) {
        return
      }
      seen.add(zone.id)
      const state = this.#client.getQueryState(this.keyOf(zone.id))
      if (state !== undefined && state.status === 'error' && state.fetchStatus !== 'fetching') {
        failed.push(zone.id)
      }
    })
    return failed
  }

  /**
   * The earliest start time among the currently running requests of the zones
   * inside `content`, at any depth, or `null` when no zone in `content` is
   * fetching.
   */
  earliestFetchStartIn(content: Slot): number | null {
    let earliest: number | null = null
    this.#walkAllZones(content, (zone) => {
      const entry = this.#fetches.get(zone.id)
      if (entry === undefined) {
        return
      }
      if (earliest === null || entry.startedAt < earliest) {
        earliest = entry.startedAt
      }
    })
    return earliest
  }

  /**
   * A request of a view or a zone starts: it cancels the running request of
   * each zone in `content`, its old content, because its response replaces
   * them. It does not go into a zone, because the cancelled request of a
   * zone cancels nothing of its own. It gives the time at which the request
   * starts, for `seedNested`.
   */
  async cancelNested(content: Slot | undefined): Promise<number> {
    const cancels: Promise<void>[] = []
    this.#eachZone(content ?? [], (zone) => {
      cancels.push(this.#client.cancelQueries({ queryKey: this.keyOf(zone.id) }))
    })
    await Promise.all(cancels)
    return Date.now()
  }

  /**
   * The response of a view or a zone came, from a request that started at
   * `startedAt`: each zone in `content` takes its content from it, and so do
   * the zones inside it. A zone that is loading now, or that got its content
   * after `startedAt`, has a newer request, and keeps its content.
   */
  seedNested(content: Slot, startedAt: number): void {
    this.#eachZone(content, (zone) => {
      const key = this.keyOf(zone.id)
      const state = this.#client.getQueryState(key)
      const hasNewerRequest =
        state !== undefined && (state.fetchStatus === 'fetching' || state.dataUpdatedAt > startedAt)
      if (hasNewerRequest) {
        return
      }
      this.#client.setQueryData(key, zone.slots.content)
      this.seedNested(zone.slots.content, startedAt)
    })
  }

  /** Notifies each listener of `startFetch` changes. */
  #notify(): void {
    for (const listener of this.#listeners) {
      listener()
    }
  }

  /** Walks every zone inside `slot` and inside each zone's cached or inline content, at any depth. */
  #walkAllZones(slot: Slot, visit: (zone: ZoneNode) => void): void {
    this.#eachZone(slot, (zone) => {
      visit(zone)
      const nested = this.#client.getQueryData<Slot>(this.keyOf(zone.id)) ?? zone.slots.content
      this.#walkAllZones(nested, visit)
    })
  }

  /** Calls `visit` for each zone in `slot`, and in the slots of its blocks. It does not go into a zone. */
  #eachZone(slot: Slot, visit: (zone: ZoneNode) => void): void {
    for (const node of slot) {
      // oxlint-disable-next-line typescript/no-unnecessary-condition -- with no block declared, `Slot` holds only zones, but an app adds its blocks to `Blocks`, and they are not zones.
      if (node.kind === 'zone') {
        visit(node)
        continue
      }
      const block: BlockShape = node
      for (const nested of Object.values(block.slots ?? {})) {
        this.#eachZone(nested, visit)
      }
    }
  }
}
