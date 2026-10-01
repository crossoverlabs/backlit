/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { E_DUPLICATE_CALLBACK, E_MISSING_CALLBACK, E_MISSING_PARAMS } from './errors.ts'
import { view, ViewBuilder } from './builders/view.ts'
import type { RequestContext } from './request_context.ts'
import { RESOLVE, RESOLVE_FOR, TO_RESPONSE } from './symbols.ts'
import { toAgentInputSchema, toAgentParamKeys } from './utils.ts'
import type {
  AgentOptions,
  AgentTool,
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

  /** Runs on each request to build the view's content; `undefined` until `use`. */
  #resolver: ViewResolver<Params, Atoms> | undefined

  /** The state atoms this view registered, when there are any ([[0123]]). */
  #atoms: Atoms | undefined

  /** What an author said about this view for agents, when they said anything. */
  #agentOptions: AgentOptions | undefined

  /** Whether a request can reach this view without a signed-in user ([[0204]]). */
  #isPublic = false

  /**
   * Takes the resource this view belongs to, the view's name, its declared
   * params, and the state atoms registered on it when there are any. The
   * resolver comes through `use` ([[0195]]).
   */
  constructor(resource: Resource, name: Name, params: Params, atoms?: Atoms) {
    this.resource = resource
    this.name = name
    this.params = params
    this.#atoms = atoms
  }

  /**
   * Attaches the resolver ([[0195]]). This method has no type parameters and
   * the definition's are fixed, so the constant that holds the result gets
   * its type before the resolver's body is looked at. A resolver can then
   * name another view's constant, and that view's resolver can name this
   * one, without an annotation on either.
   *
   * ```ts
   * const edit = customers.view('edit', ['id']).use(async (ctx, view) => { ... })
   * ```
   */
  use(resolver: ViewResolver<Params, Atoms>): ViewDefinition<Resource, Name, Params, Atoms> {
    if (this.#resolver !== undefined) {
      throw new E_DUPLICATE_CALLBACK(['view', this.name, this.resource])
    }

    this.#resolver = resolver
    return this
  }

  /** Whether `use` gave this view its resolver. The app checks it at load. */
  get hasCallback(): boolean {
    return this.#resolver !== undefined
  }

  /**
   * Marks this view public ([[0204]]). A view is private by default. A
   * middleware reads the flag from `ctx.isPublic`, and the zones of this view
   * use the same flag.
   *
   * ```ts
   * auth.view('sign_in').public().use(...)
   * ```
   */
  public(): this {
    this.#isPublic = true
    return this
  }

  /** Whether `public` marked this view public ([[0204]]). */
  get isPublic(): boolean {
    return this.#isPublic
  }

  /**
   * Makes this view usable by agents. The description is the opt-in: an
   * agent tool builder turns every view with agent options into a tool,
   * named `resource_view`, that a model calls with the view's params and
   * gets the address back as a link. A view without agent options is not a
   * tool.
   */
  setAgentOptions(options: AgentOptions): this {
    this.#agentOptions = options
    return this
  }

  /** The agent options an author gave this view, or `undefined` for none. */
  get agentOptions(): AgentOptions | undefined {
    return this.#agentOptions
  }

  /**
   * The state atoms registered on this view, keyed by their code-side
   * handles, or `undefined` for none. A link to this view reads its filters
   * here to spell their values ([[0169]]).
   */
  get atoms(): Atoms | undefined {
    return this.#atoms
  }

  /**
   * The tool a model calls to open this view, or `undefined` when the view
   * has no agent options. The tool is data: the host runs it through
   * `app.renderView` with the input bound to args in param order, and
   * answers with the address as a link.
   */
  toAgentTool(): AgentTool | undefined {
    if (this.#agentOptions === undefined) {
      return undefined
    }

    return {
      name: `${this.resource}_${this.name}`,
      description: this.#agentOptions.description,
      source: { kind: 'link', resource: this.resource, view: this.name },
      input: toAgentInputSchema(toAgentParamKeys(this.params)),
      mutates: false,
    }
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
    if (this.#resolver === undefined) {
      throw new E_MISSING_CALLBACK(['view', this.name, this.resource])
    }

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
