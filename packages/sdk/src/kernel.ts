/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import MiddlewareStore from '@poppinss/middleware'
import type { ErrorResponse, RedirectResponse, SearchParams, TargetMode } from '@backlit/contract'

import { E_NO_RESPONSE } from './errors.ts'
import { TO_RESPONSE } from './symbols.ts'
import type { Resource } from './resource.ts'
import type { HttpRequest } from './http_request.ts'
import { RequestContext } from './request_context.ts'
import type {
  FieldBuilderContract,
  Middleware,
  MiddlewareLoader,
  ResourceLoader,
  Transport,
  ValidActionResponse,
  ValidLookupResponse,
  ValidViewResponse,
  ValidZoneResponse,
} from './types.ts'

/** A loaded resource, read without the app's typed generics. */
type LoadedResource = Resource<string, readonly FieldBuilderContract<string>[]>

/** The error response for an address that does not exist ([[0107]]). */
function notFound(code: string): ErrorResponse {
  return { kind: 'error', status: 404, code }
}

/**
 * Reads the surface a request renders into from its `X-Backlit-Mode`
 * header. An absent or unknown value reads as `page`, so an adapter that
 * never sends the header serves pages, unchanged.
 */
function modeOf(request: HttpRequest | undefined): TargetMode {
  const value = request?.headers()['x-backlit-mode']
  return value === 'modal' || value === 'drawer' ? value : 'page'
}

/**
 * Runs one request through the app ([[0109]]): it creates the context, runs
 * the middleware pipeline, finds the definition, and runs the resolver as the
 * pipeline's final handler. The app owns registration and the manifest; the
 * kernel owns the request.
 *
 * Middleware runs before the address is resolved, so it can reject or
 * redirect a request whose view or action does not exist — a rejection does
 * not show if the address exists.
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
   */
  async #run<Resolved>(
    ctx: RequestContext<any, any, any, any>,
    request: HttpRequest | undefined,
    finalHandler: () => Promise<Resolved>
  ): Promise<Resolved | RedirectResponse | ErrorResponse> {
    const store = await this.#resolveStore()

    let resolved: Resolved | undefined
    let returned: RedirectResponse | ErrorResponse | undefined

    await store
      .runner()
      .finalHandler(async () => {
        resolved = await finalHandler()
      })
      .run(async (middleware, next) => {
        const response = await middleware(ctx, request, next)
        if (response !== undefined && TO_RESPONSE in response) {
          returned ??= response[TO_RESPONSE]()
        }
      })

    if (resolved !== undefined) {
      return resolved
    }
    if (returned !== undefined) {
      return returned
    }

    throw new E_NO_RESPONSE([`${ctx.resource}/${ctx.name}`])
  }

  /**
   * Serves one view request ([[0109]]). The address is resolved after the
   * pipeline ran: the resource must be registered, the view must exist on it,
   * and the args arity must match the declaration — an address with the wrong
   * arity does not exist ([[0094]], [[0107]]).
   */
  async renderView(
    resource: string,
    view: string,
    args: string[] = [],
    transport?: Transport,
    search?: SearchParams
  ): Promise<ValidViewResponse> {
    const ctx = new RequestContext<'view'>({
      kind: 'view',
      resource,
      name: view,
      mode: modeOf(transport?.request),
      args,
      ...(search && { search }),
    })

    return this.#run(ctx, transport?.request, async () => {
      const loaded = await this.#findResource(resource)
      if (loaded === undefined) {
        return notFound('E_RESOURCE_NOT_FOUND')
      }

      const definition = loaded.getView(view)
      if (definition === undefined || definition.params.length !== args.length) {
        return notFound('E_VIEW_NOT_FOUND')
      }

      return definition.resolve(ctx)
    })
  }

  /**
   * Serves one zone partial ([[0109]]). A partial is addressed by its view,
   * so the address rules are the view's; a zone that composition does not
   * find stays `E_ZONE_NOT_FOUND`, returned by `resolveZone` ([[0100]]).
   */
  async renderZone(
    resource: string,
    view: string,
    zone: string,
    args: string[] = [],
    transport?: Transport,
    search?: SearchParams
  ): Promise<ValidZoneResponse> {
    const ctx = new RequestContext<'zone'>({
      kind: 'zone',
      resource,
      name: view,
      mode: modeOf(transport?.request),
      args,
      ...(search && { search }),
    })

    return this.#run(ctx, transport?.request, async () => {
      const loaded = await this.#findResource(resource)
      if (loaded === undefined) {
        return notFound('E_RESOURCE_NOT_FOUND')
      }

      const definition = loaded.getView(view)
      if (definition === undefined || definition.params.length !== args.length) {
        return notFound('E_VIEW_NOT_FOUND')
      }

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
    const ctx = new RequestContext<'action'>({
      kind: 'action',
      resource,
      name: action,
      mode: modeOf(transport?.request),
      args,
      data: payload,
    })

    return this.#run(ctx, transport?.request, async () => {
      const loaded = await this.#findResource(resource)
      if (loaded === undefined) {
        return notFound('E_RESOURCE_NOT_FOUND')
      }

      const definition = loaded.getAction(action)
      if (definition === undefined || definition.params.length !== args.length) {
        return notFound('E_ACTION_NOT_FOUND')
      }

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
    const ctx = new RequestContext<'lookup'>({
      kind: 'lookup',
      resource,
      name: lookup,
      args,
      searchQuery,
    })

    return this.#run(ctx, transport?.request, async () => {
      const loaded = await this.#findResource(resource)
      if (loaded === undefined) {
        return notFound('E_RESOURCE_NOT_FOUND')
      }

      const definition = loaded.getLookup(lookup)
      if (definition === undefined || definition.params.length !== args.length) {
        return notFound('E_LOOKUP_NOT_FOUND')
      }

      return definition.resolve(ctx)
    })
  }
}
