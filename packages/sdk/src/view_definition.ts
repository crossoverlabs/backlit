/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { view } from './builders/view.ts'
import { E_MISSING_PARAMS } from './errors.ts'
import { RequestContext } from './request_context.ts'
import { RESOLVE, RESOLVE_FOR } from './symbols.ts'
import type {
  ParamNames,
  ParamValues,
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
  #resolver: ViewResolver<Params>

  /**
   * Takes the resource this view belongs to, the view's name, its declared
   * params, and its resolver.
   */
  constructor(resource: Resource, name: Name, params: Params, resolver: ViewResolver<Params>) {
    this.resource = resource
    this.name = name
    this.params = params
    this.#resolver = resolver
  }

  /**
   * Fills the declared params from the ordered values of an invocation,
   * refusing one that does not carry every declared value. It throws rather
   * than returning nothing because every path into the view goes through
   * here. A resolver cannot run without them. A host checks the address first
   * and returns a not-found response before it reaches this code.
   */
  #fill(values: string[]): ParamValues<Params> {
    if (values.length < this.params.length) {
      throw new E_MISSING_PARAMS([this.resource, this.name])
    }

    return Object.fromEntries(
      this.params.map((name, index) => [name, values[index]])
    ) as ParamValues<Params>
  }

  /**
   * Runs the resolver and hands back the view builder, filled but not yet
   * resolved.
   */
  async #compose(ctx: RequestContext<'view' | 'zone', Params>) {
    const viewBuilder = view(this.name)
    const content = await this.#resolver(ctx, viewBuilder)
    return viewBuilder.useContent(Array.isArray(content) ? content : [content])
  }

  /**
   * Builds the context for one request from the args the address carried.
   * Args beyond the declaration are simply not read.
   */
  protected createContext(
    kind: 'view' | 'zone',
    values: string[]
  ): RequestContext<'view' | 'zone', Params> {
    return new RequestContext<'view' | 'zone', Params>({
      kind,
      resource: this.resource,
      name: this.name,
      args: values.slice(0, this.params.length),
      paramValues: this.#fill(values),
    })
  }

  /**
   * The view's complete address ([[0094]]), from the ordered args for its
   * declared params. The key is the address's string form —
   * `resource/view/…args` — derived here and never carried on the wire. A
   * number is taken as readily as a string and becomes one on the way out.
   */
  address(values: (string | number)[] = []): ViewAddress {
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
   * Resolves one view request for the ordered args in its address. The
   * response is a success response that contains the view node ([[0100]]).
   */
  async resolve(values: string[] = []): Promise<ValidViewResponse> {
    const ctx = this.createContext('view', values)
    const viewBuilder = await this.#compose(ctx)
    const node = await viewBuilder[RESOLVE](ctx)

    return { kind: 'success', status: 200, node }
  }

  /**
   * Resolves one zone request by its name. The response is a success response
   * that contains the zone node ([[0100]]).
   */
  async resolveZone(zone: string, values: string[] = []): Promise<ValidZoneResponse> {
    const ctx = this.createContext('zone', values)
    const viewBuilder = await this.#compose(ctx)
    const node = await viewBuilder[RESOLVE_FOR](ctx, zone)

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
