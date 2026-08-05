/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { E_DUPLICATE_ZONE } from './errors.ts'

import type { ParamNames, ParamValues } from './types.ts'

/**
 * Everything one request knows, in one object. It is created once per request
 * and shared by reference with the view resolver, every zone resolver, and every
 * builder resolved along the way.
 *
 * The generic is the view's declared param names, so `ctx.paramValues` reads
 * back exactly what was declared ([[0094]]). Where the declaration is out of
 * reach — a zone resolver's signature, a builder's — the default keeps
 * `paramValues` a plain record of strings.
 */
export class ViewContext<Params extends ParamNames = ParamNames> {
  /** The resource the view belongs to. */
  readonly resource: string

  /** The view's name — not a zone's. */
  readonly view: string

  /**
   * The args the view was addressed with, in declared order — the address
   * tail, exactly as a zone or a form node carries it ([[0094]], [[0098]]).
   */
  readonly args: string[]

  /**
   * The same args keyed by the declared param names, typed from the
   * declaration — what a resolver reads. Every value is an opaque string the
   * resolver interprets; a view that declares no params gets an empty record.
   */
  readonly paramValues: ParamValues<Params>

  /** Every zone name seen on this request, including the ones it skipped. */
  readonly #zones = new Set<string>()

  /**
   * Takes the view this request is for, and the args it was addressed with —
   * ordered for the nodes that carry the tail, named for the resolver.
   */
  constructor(request: {
    resource: string
    view: string
    args?: string[]
    paramValues?: ParamValues<Params>
  }) {
    this.resource = request.resource
    this.view = request.view
    this.args = request.args ?? []
    this.paramValues = request.paramValues ?? ({} as ParamValues<Params>)
  }

  /**
   * Records a zone, refusing a second one under the same name. Two zones
   * sharing a name leaves neither of them addressable, so this is a broken
   * tree rather than bad data.
   */
  register(zone: string) {
    if (this.#zones.has(zone)) {
      throw new E_DUPLICATE_ZONE([zone])
    }

    this.#zones.add(zone)
  }
}
