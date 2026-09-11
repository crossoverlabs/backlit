/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SearchParams } from '@backlit/contract'

import { dropDependentState } from './search_state.ts'
import type {
  SearchParamsAdapter,
  SearchParamsSynchronizerContract,
  StateControl,
} from './types.ts'

/**
 * The search params synchronizer ([[0126]]): every state write funnels
 * through here and comes out as one final state for the host adapter. The
 * provider constructs it with the adapter's write half, which lives nowhere
 * else — a control cannot write directly, and the context exposes only the
 * read half.
 *
 * The registry is how it knows what a write must reset. Controls register
 * with the flags their node carried, so the synchronizer never knows an
 * atom kind by name and an extension's kind participates with no client
 * change.
 */
export class SearchParamsSynchronizer implements SearchParamsSynchronizerContract {
  /** The adapter's write half — the one exit to the host. */
  #write: SearchParamsAdapter['write']

  /** The rendered state controls, registered on mount and removed on unmount. */
  #controls = new Set<StateControl>()

  /** Takes the host adapter's write function. */
  constructor(write: SearchParamsAdapter['write']) {
    this.#write = write
  }

  /** Adds one control to the registry. Returns the removal. */
  register(control: StateControl): () => void {
    this.#controls.add(control)
    return () => this.#controls.delete(control)
  }

  /**
   * Proxies the next state to the host. A write from a control that
   * defines the result first removes the state of every registered control
   * that depends on it in the writer's boundary: a zone write resets that
   * zone's dependents, a view-scope write resets them all. The change and
   * the removals land in one write, so the back button restores both
   * together ([[0126]]).
   */
  write(writer: StateControl, next: SearchParams, dialog: number | undefined): void {
    if (!writer.definesResult) {
      this.#write(next, dialog)
      return
    }

    const dependents = new Set<string>()

    for (const control of this.#controls) {
      if (control.dependsOnResult && (writer.zone === undefined || control.zone === writer.zone)) {
        dependents.add(control.keyword)
      }
    }

    this.#write(dropDependentState(next, dependents, writer.zone), dialog)
  }
}
