/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BlockShape, Slot } from '@usebacklit/protocol'

import type { StateQuery } from '../state/state_query.ts'

/**
 * Records the exact `embedStateKey` at which each server-rendered `EmbedNode`'s
 * inline `zone.slots.content` was produced, so `useZone` seeds inline content
 * only when the active URL state matches that exact key.
 */
export class ZoneSeedRegistry {
  readonly #stateKeys = new WeakMap<Slot, string>()

  /** Record the `embedStateKey` that produced every `EmbedNode` inside `slot`. */
  recordSlotSeeds(slot: Slot, stateQuery: StateQuery): void {
    for (const block of slot) {
      if (block.kind === 'embed') {
        this.#stateKeys.set(block.zone.slots.content, stateQuery.embedStateKey(block.id))
        this.recordSlotSeeds(block.zone.slots.content, stateQuery)
        continue
      }
      const shape = block as BlockShape
      if (shape.slots === undefined) {
        continue
      }
      for (const childSlot of Object.values(shape.slots)) {
        if (Array.isArray(childSlot)) {
          this.recordSlotSeeds(childSlot, stateQuery)
        }
      }
    }
  }

  /** Return the `embedStateKey` recorded for `content`, or `undefined` if not recorded. */
  stateKeyFor(content: Slot): string | undefined {
    return this.#stateKeys.get(content)
  }
}
