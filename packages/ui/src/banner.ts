/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BannerEntry, BannerStoreContract } from './types.ts'

/**
 * The banner store ([[0108]]): the ambient conditions the shell's banner
 * renders — the server unreachable, the connection gone. Entries are keyed
 * state, not a queue: a repeated report replaces its entry, and the source
 * that reported one clears it when the condition ends, so the banner shows
 * current conditions, not history.
 *
 * A failure with its own surface never lands here: a protocol error response
 * renders at its producer ([[0107]]), and a renderer crash stays with the
 * error boundary.
 */
export class BannerStore implements BannerStoreContract {
  #entries = new Map<string, BannerEntry>()
  #listeners = new Set<() => void>()

  /**
   * Kept as its own array so `entries` returns a stable reference between
   * changes — what `useSyncExternalStore` compares snapshots by.
   */
  #snapshot: BannerEntry[] = []

  /** Adds or replaces the entry under its key. */
  report(entry: BannerEntry): void {
    this.#entries.set(entry.key, entry)
    this.#publish()
  }

  /**
   * Removes one entry. Clearing a key that holds nothing notifies nobody, so
   * a source can clear on every success without causing renders.
   */
  clear(key: string): void {
    if (this.#entries.delete(key)) {
      this.#publish()
    }
  }

  /** The current entries, in the order they were first reported. */
  entries(): BannerEntry[] {
    return this.#snapshot
  }

  /** Notifies on every change. Returns the unsubscribe. */
  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener)
    return () => this.#listeners.delete(listener)
  }

  #publish(): void {
    this.#snapshot = [...this.#entries.values()]
    for (const listener of this.#listeners) {
      listener()
    }
  }
}
