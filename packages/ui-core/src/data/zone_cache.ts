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

  constructor(client: QueryClient) {
    this.#client = client
  }

  /** The query key of the zone with the ID `id`. */
  keyOf(id: string): readonly ['zone', string] {
    return ['zone', id]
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
