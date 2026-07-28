/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { E_DUPLICATE_ZONE } from './errors.ts'

/**
 * Everything one request knows, in one object. It is created once per request
 * and shared by reference with the view resolver, every zone resolver, and every
 * builder resolved along the way.
 */
export class ViewContext {
  /** The resource the view belongs to. */
  readonly resource: string

  /** The view's id — not a zone's. */
  readonly view: string

  /** Every zone id seen on this request, including the ones it skipped. */
  readonly #zones = new Set<string>()

  /**
   * Takes the view this request is for.
   */
  constructor(request: { resource: string; view: string }) {
    this.resource = request.resource
    this.view = request.view
  }

  /**
   * Records a zone, refusing a second one under the same id. Two zones sharing
   * an id leaves neither of them addressable, so this is a broken tree rather
   * than bad data.
   */
  register(zoneId: string) {
    if (this.#zones.has(zoneId)) {
      throw new E_DUPLICATE_ZONE([zoneId])
    }

    this.#zones.add(zoneId)
  }
}
