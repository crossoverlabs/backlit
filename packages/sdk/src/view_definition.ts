/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { E_MISSING_PARAMS } from './errors.ts'
import { view, ViewBuilder } from './builders/view.ts'
import type { RequestContext } from './request_context.ts'
import { RESOLVE, RESOLVE_FOR, TO_RESPONSE } from './symbols.ts'
import type {
  ParamNames,
  StateAtoms,
  ValidViewResponse,
  ValidZoneResponse,
  ViewAddress,
  ViewResolver,
} from './types.ts'

/**
 * A view registered on a resource.
 *
 * The resource name, the view name and the declared params are type
 * parameters, so a reference to another view is checked — including whether
 * its params can be filled. Break a reference cycle by writing the type out:
 * `ViewDefinition<'users', 'detail', readonly ['id']>`.
 */
export class ViewDefinition<
  Resource extends string,
  Name extends string,
  Params extends ParamNames = readonly [],
  Atoms extends StateAtoms = {},
> {
  /** The resource this view belongs to. */
  readonly resource: Resource

  /** The view's name, unique within its resource. */
  readonly name: Name

  /**
   * The params this view declares ([[0094]]): the names, in the order the
   * address tail carries their values. A view that declares none is complete
   * on its own.
   */
  readonly params: Params

  /** Runs on each request to build the view's content. */
  #resolver: ViewResolver<Params, Atoms>

  /** The state atoms this view registered, when there are any ([[0123]]). */
  #atoms: Atoms | undefined

  /**
   * Takes the resource this view belongs to, the view's name, its declared
   * params, its resolver, and the state atoms registered on it when there
   * are any.
   */
  constructor(
    resource: Resource,
    name: Name,
    params: Params,
    resolver: ViewResolver<Params, Atoms>,
    atoms?: Atoms
  ) {
    this.resource = resource
    this.name = name
    this.params = params
    this.#resolver = resolver
    this.#atoms = atoms
  }

  /**
   * Runs the resolver and hands back the view builder, filled but not yet
   * resolved. When the resolver returned a response instead of content, that
   * response comes back in the builder's place. The registered atoms ride in
   * on the builder, so the resolver reads the bindings off `view.state`.
   *
   * The view-scope field names are reserved before composition ([[0124]]),
   * so every zone the resolver declares registers against them.
   */
  async #compose(ctx: RequestContext<'view' | 'zone', Params>) {
    const viewBuilder = view<Atoms>(this.name, this.#atoms)

    if (this.#atoms !== undefined) {
      ctx.reserveStateFields(viewBuilder.state)
    }

    const returned = await this.#resolver(ctx, viewBuilder)

    if (!Array.isArray(returned) && TO_RESPONSE in returned) {
      return returned[TO_RESPONSE]()
    }

    return viewBuilder.setContent(Array.isArray(returned) ? returned : [returned])
  }

  /**
   * The view's complete address ([[0094]]), from the ordered args for its
   * declared params. The key is the address's string form —
   * `resource/view/…args` — derived here and never carried on the wire. A
   * number is taken as readily as a string and becomes one on the way out.
   */
  getAddress(values: (string | number)[] = []): ViewAddress {
    const args = values.map(String)

    if (args.length < this.params.length) {
      throw new E_MISSING_PARAMS([this.resource, this.name])
    }

    return {
      resource: this.resource,
      view: this.name,
      args,
      key: [this.resource, this.name, ...args].join('/'),
    }
  }

  /**
   * Resolves one view request with the context the kernel created ([[0109]]).
   * The declared params are filled here, from the definition that knows them.
   * The response is a success response that contains the view node ([[0100]]).
   * A redirect or error response the resolver returned passes through
   * unchanged.
   */
  async resolve(ctx: RequestContext<'view' | 'zone', Params>): Promise<ValidViewResponse> {
    ctx.fillParams(this.params)

    const composed = await this.#compose(ctx)

    if (!(composed instanceof ViewBuilder)) {
      return composed
    }

    const node = await composed[RESOLVE](ctx)
    return { kind: 'success', status: 200, node }
  }

  /**
   * Resolves one zone request by its name, with the context the kernel
   * created ([[0109]]). The response is a success response that contains the
   * zone node ([[0100]]). A redirect or error response the resolver returned
   * passes through unchanged: the partial runs the same view resolver, so the
   * zone answers what the view would.
   */
  async resolveZone(
    ctx: RequestContext<'view' | 'zone', Params>,
    zone: string
  ): Promise<ValidZoneResponse> {
    ctx.fillParams(this.params)

    const composed = await this.#compose(ctx)

    if (!(composed instanceof ViewBuilder)) {
      return composed
    }

    const node = await composed[RESOLVE_FOR](ctx, zone)

    if (node === undefined) {
      return {
        kind: 'error',
        status: 404,
        code: 'E_ZONE_NOT_FOUND',
      }
    }

    return { kind: 'success', status: 200, node }
  }
}
