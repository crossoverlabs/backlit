/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { E_DUPLICATE_ZONE } from './errors.ts'
import type { ViewContext } from './types.ts'

/**
 * What a walk threads through the composition, kept apart from the request
 * context an author sees: a resolver and a zone's callback are handed `request`
 * and never this.
 *
 * One request is one instance. The zone registry is per-walk rather than
 * per-view, which is what lets two views carry the same zone id while two zones
 * in one view cannot ([[0056]]).
 */
export class ResolveContext {
  /**
   * The request state a view's resolver and a zone's callback are given. It is
   * required, because it says which view is being resolved and a zone stamps
   * itself from it — a default would let a zone reach the wire unaddressable.
   */
  readonly request: ViewContext

  /** Every zone id met on this walk, skipped ones included ([[0056]]). */
  readonly #zones = new Set<string>()

  constructor(request: ViewContext) {
    this.request = request
  }

  /**
   * Records a zone, refusing a second one under the same id. A duplicate leaves
   * both unaddressable, which is structural invalidity rather than bad data
   * ([[0029]]).
   *
   * The walk calls this for every zone it meets, including ones a partial
   * request skips, so a duplicate surfaces on every request rather than only
   * the ones that reach both ([[0056]]).
   */
  register(zoneId: string) {
    if (this.#zones.has(zoneId)) {
      throw new E_DUPLICATE_ZONE([zoneId])
    }

    this.#zones.add(zoneId)
  }
}
