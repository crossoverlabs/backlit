/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import MiddlewareStore from '@poppinss/middleware'
import type { ErrorResponse, SearchParams, Response as ProtocolResponse } from '@backlit/contract'

import { E_NO_RESPONSE, E_UNAUTHENTICATED } from './errors.ts'
import { ViewBuilder } from './builders/view.ts'
import { LookupBuilder } from './builders/lookup.ts'
import { RequestContext } from './request_context.ts'
import { RESOLVE, RESOLVE_FOR, TO_NODE, TO_RESPONSE } from './symbols.ts'
import type {
  LoadedResource,
  Middleware,
  MiddlewareLoader,
  ResourceLoader,
  Transport,
  ValidActionResponse,
  ValidLookupResponse,
  ValidViewResponse,
  ValidZoneResponse,
} from './types.ts'

/**
 * Runs one request through the app ([[0109]]): it resolves the address,
 * creates the context, runs the middleware pipeline, and runs the resolver as
 * the pipeline's final handler. The app owns registration and the manifest;
 * the kernel owns the request.
 *
 * An address is mounted when the resource is registered, the definition
 * exists on it, the args arity matches the declared params, and the
 * definition has a resolver ([[0204]]). An address with the wrong arity does
 * not exist ([[0094]], [[0107]]).
 *
 * The address is resolved before middleware runs, so a middleware reads
 * `ctx.isMounted` and `ctx.isPublic`. The not-found response comes from the
 * final handler, after middleware. A middleware therefore answers a missing
 * address the same way as a private one, and a rejection does not show if the
 * address exists.
 */
export class Kernel {
  /**
   * The app's flat resource map, since a request addresses a resource by name
   * alone.
   */
  #resources: Record<string, ResourceLoader>

  /** The registered middleware, as lazy imports, in registration order. */
  #middleware: MiddlewareLoader[]

  /**
   * The resolved store, behind a shared promise: two racing first requests
   * build it once. No middleware module runs before the first request.
   */
  #store?: Promise<MiddlewareStore<Middleware>>

  constructor(resources: Record<string, ResourceLoader>, middleware: MiddlewareLoader[]) {
    this.#resources = resources
    this.#middleware = middleware
  }

  /** Resolves the lazy imports once and fills the store in registration order. */
  #resolveStore(): Promise<MiddlewareStore<Middleware>> {
    return (this.#store ??= (async () => {
      const store = new MiddlewareStore<Middleware>()
      for (const loader of this.#middleware) {
        const { default: middleware } = await loader()
        store.add(middleware)
      }
      store.freeze()
      return store
    })())
  }

  /** Returns the named resource, or `undefined` when it is not registered. */
  async #findResource(resource: string): Promise<LoadedResource | undefined> {
    const loader = this.#resources[resource]
    if (loader === undefined) {
      return undefined
    }

    const { default: loaded } = await loader()
    return loaded as LoadedResource
  }

  /** The error response for an address that does not exist ([[0107]]). */
  #notFound(code: string): ErrorResponse {
    return { kind: 'error', status: 404, code }
  }

  /**
   * The response for a private address without a user ([[0205]]). A view, a
   * zone, or an action request that came through HTTP is redirected to the
   * login page, and the renderer follows the redirect. A lookup request, and
   * a request without HTTP, gets the `401` error response.
   */
  #rejectUnauthenticated(ctx: RequestContext<any, any, any, any>): ProtocolResponse {
    if (ctx.http !== undefined && ctx.kind !== 'lookup') {
      return ctx.redirectTo({ resource: 'auth', view: 'login' })[TO_RESPONSE]()
    }

    return { kind: 'error', status: 401, code: 'E_UNAUTHENTICATED' }
  }

  /**
   * Makes the protocol response from what a middleware returned. A view or a
   * lookup builder from `ctx.view()` or `ctx.lookup()` is a response
   * ([[0206]]): the kernel resolves its content here. For a zone request, the
   * view builder resolves only the zone that `ctx.zone` names, and a zone the
   * content does not have is `E_ZONE_NOT_FOUND`, the same as for a
   * definition. A response builder makes its own response. Nothing returned
   * is no response.
   */
  async #toResponse(
    ctx: RequestContext<any, any, any, any>,
    returned: Awaited<ReturnType<Middleware>>
  ): Promise<ProtocolResponse | undefined> {
    if (returned instanceof ViewBuilder) {
      // `ctx.view()` throws for other request kinds, so this is a view or a
      // zone request.
      const viewCtx = ctx as RequestContext<'view' | 'zone'>

      if (viewCtx.kind === 'zone' && viewCtx.zone !== undefined) {
        const node = await returned[RESOLVE_FOR](viewCtx, viewCtx.zone)
        return node === undefined
          ? this.#notFound('E_ZONE_NOT_FOUND')
          : { kind: 'success', status: 200, node }
      }

      return { kind: 'success', status: 200, node: await returned[RESOLVE](viewCtx) }
    }

    if (returned instanceof LookupBuilder) {
      return { kind: 'success', status: 200, node: returned[TO_NODE](ctx) }
    }

    if (returned !== undefined && TO_RESPONSE in returned) {
      return returned[TO_RESPONSE]()
    }

    return undefined
  }

  /**
   * Runs the pipeline with the request work as its final handler.
   *
   * Responses are captured here rather than read from the chain's return: a
   * middleware that runs `await next()` without returning its value would
   * drop a downstream return. The executor captures what a middleware
   * returned, the final handler captures what the resolver returned, and the
   * resolver's response wins — an observer cannot change a response
   * ([[0103]]). A middleware that stopped the chain without a response left
   * the request without an answer, which is an authoring fault, so it throws.
   *
   * A middleware can return every response of every request kind ([[0204]]).
   * It reads `ctx.kind` to return a correct one, and the type system cannot
   * check that, so its response is read as the response of this request.
   *
   * `E_UNAUTHENTICATED` from `ctx.ensureIsLoggedIn()`, in a middleware, the
   * final handler, or a resolver, becomes the rejection ([[0205]]). Every
   * other exception still throws.
   */
  async #run<Resolved>(
    ctx: RequestContext<any, any, any, any>,
    finalHandler: () => Promise<Resolved>
  ): Promise<Resolved> {
    const store = await this.#resolveStore()

    let resolved: Resolved | undefined
    let returned: Resolved | undefined

    try {
      await store
        .runner()
        .finalHandler(async () => {
          resolved = await finalHandler()
        })
        .run(async (middleware, next) => {
          const response = await this.#toResponse(ctx, await middleware(ctx, next))
          if (response !== undefined) {
            returned ??= response as Resolved
          }
        })
    } catch (error) {
      if (error instanceof E_UNAUTHENTICATED) {
        return this.#rejectUnauthenticated(ctx) as Resolved
      }
      throw error
    }

    if (resolved !== undefined) {
      return resolved
    }
    if (returned !== undefined) {
      return returned
    }

    throw new E_NO_RESPONSE([`${ctx.resource}/${ctx.name}`])
  }

  /** Serves one view request ([[0109]]). */
  async renderView(
    resource: string,
    view: string,
    args: string[] = [],
    transport?: Transport,
    search?: SearchParams
  ): Promise<ValidViewResponse> {
    const loaded = await this.#findResource(resource)
    const definition = loaded?.getView(view)
    const isMounted =
      definition !== undefined && definition.params.length === args.length && definition.hasCallback

    const ctx = new RequestContext<'view'>({
      kind: 'view',
      resource,
      name: view,
      args,
      isMounted,
      isPublic: isMounted && definition.isPublic,
      ...(transport && { http: transport.http }),
      ...(search && { search }),
    })

    if (isMounted) {
      ctx.fillParams(definition.params)
    }

    return this.#run(ctx, async () => {
      if (loaded === undefined) {
        return this.#notFound('E_RESOURCE_NOT_FOUND')
      }
      if (!isMounted) {
        return this.#notFound('E_VIEW_NOT_FOUND')
      }

      ctx.ensureIsLoggedIn()
      return definition.resolve(ctx)
    })
  }

  /**
   * Serves one zone partial ([[0109]]). A partial is addressed by its view,
   * so the address rules and the public flag are the view's ([[0204]]). A
   * zone that composition does not find stays `E_ZONE_NOT_FOUND`, returned
   * by `resolveZone` ([[0100]]).
   */
  async renderZone(
    resource: string,
    view: string,
    zone: string,
    args: string[] = [],
    transport?: Transport,
    search?: SearchParams
  ): Promise<ValidZoneResponse> {
    const loaded = await this.#findResource(resource)
    const definition = loaded?.getView(view)
    const isMounted =
      definition !== undefined && definition.params.length === args.length && definition.hasCallback

    const ctx = new RequestContext<'zone'>({
      kind: 'zone',
      resource,
      name: view,
      zone,
      args,
      isMounted,
      isPublic: isMounted && definition.isPublic,
      ...(transport && { http: transport.http }),
      ...(search && { search }),
    })

    if (isMounted) {
      ctx.fillParams(definition.params)
    }

    return this.#run(ctx, async () => {
      if (loaded === undefined) {
        return this.#notFound('E_RESOURCE_NOT_FOUND')
      }
      if (!isMounted) {
        return this.#notFound('E_VIEW_NOT_FOUND')
      }

      ctx.ensureIsLoggedIn()
      return definition.resolveZone(ctx, zone)
    })
  }

  /**
   * Runs one action ([[0109]]). The parsed payload sits on the context from
   * creation, so middleware can read it; the definition validates it and
   * replaces `ctx.data` with the schema's output before the handler runs.
   */
  async handleAction(
    resource: string,
    action: string,
    payload: unknown,
    args: string[] = [],
    transport?: Transport
  ): Promise<ValidActionResponse> {
    const loaded = await this.#findResource(resource)
    const definition = loaded?.getAction(action)
    const isMounted =
      definition !== undefined && definition.params.length === args.length && definition.hasCallback

    const ctx = new RequestContext<'action'>({
      kind: 'action',
      resource,
      name: action,
      args,
      isMounted,
      isPublic: isMounted && definition.isPublic,
      ...(transport && { http: transport.http }),
      data: payload,
    })

    if (isMounted) {
      ctx.fillParams(definition.params)
    }

    return this.#run(ctx, async () => {
      if (loaded === undefined) {
        return this.#notFound('E_RESOURCE_NOT_FOUND')
      }
      if (!isMounted) {
        return this.#notFound('E_ACTION_NOT_FOUND')
      }

      ctx.ensureIsLoggedIn()
      return definition.attempt(ctx)
    })
  }

  /**
   * Serves one lookup request ([[0109]]). The address is the resource, the
   * name, and the args for the params the lookup declares ([[0154]]); a
   * lookup whose params the args do not cover, or a lookup that declares
   * none and is addressed with some, does not exist at that arity, the same
   * as a view.
   */
  async handleLookup(
    resource: string,
    lookup: string,
    searchQuery: string,
    args: string[] = [],
    transport?: Transport
  ): Promise<ValidLookupResponse> {
    const loaded = await this.#findResource(resource)
    const definition = loaded?.getLookup(lookup)
    const isMounted =
      definition !== undefined && definition.params.length === args.length && definition.hasCallback

    const ctx = new RequestContext<'lookup'>({
      kind: 'lookup',
      resource,
      name: lookup,
      args,
      isMounted,
      isPublic: isMounted && definition.isPublic,
      ...(transport && { http: transport.http }),
      searchQuery,
    })

    if (isMounted) {
      ctx.fillParams(definition.params)
    }

    return this.#run(ctx, async () => {
      if (loaded === undefined) {
        return this.#notFound('E_RESOURCE_NOT_FOUND')
      }
      if (!isMounted) {
        return this.#notFound('E_LOOKUP_NOT_FOUND')
      }

      ctx.ensureIsLoggedIn()
      return definition.resolve(ctx)
    })
  }
}
