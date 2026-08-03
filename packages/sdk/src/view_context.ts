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

  /**
   * The row this request named, for a view addressed by one ([[0093]]). A
   * collection view is not addressed with a row and this is `undefined` there.
   *
   * A row view's resolver never reads it from here: it is handed a
   * `RowViewContext`, where the same value is required rather than optional, so
   * the resolver that cannot work without an id is never given one that might
   * be missing.
   */
  readonly rowId: string | undefined

  /** Every zone id seen on this request, including the ones it skipped. */
  readonly #zones = new Set<string>()

  /**
   * Takes the view this request is for, and the row it named when it named one.
   */
  constructor(request: { resource: string; view: string; rowId?: string }) {
    this.resource = request.resource
    this.view = request.view
    this.rowId = request.rowId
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

/**
 * What a row view's resolver is handed: the same context, with the row it was
 * addressed with required rather than optional ([[0077]] asked for exactly
 * this — "the id reaching the resolver through a context that carries it as a
 * required value").
 *
 * Nothing is added. The whole of the difference is the type, which is where the
 * difference belongs: a resolver that exists to show one row should not be
 * written around the possibility of not being given one, and a request that
 * names no row never reaches it ([[0093]]).
 */
export class RowViewContext extends ViewContext {
  declare readonly rowId: string

  /**
   * Takes the view this request is for and the row it named, which a row view
   * always has.
   */
  constructor(request: { resource: string; view: string; rowId: string }) {
    super(request)
  }
}
