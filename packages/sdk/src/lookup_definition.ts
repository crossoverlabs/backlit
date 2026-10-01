/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { TO_NODE, TO_RESPONSE } from './symbols.ts'
import type { RequestContext } from './request_context.ts'
import { E_DUPLICATE_CALLBACK, E_MISSING_CALLBACK } from './errors.ts'
import { LookupBuilder } from './builders/lookup.ts'
import { toAgentInputSchema, toAgentParamKeys } from './utils.ts'
import type {
  AgentOptions,
  AgentTool,
  FieldBuilderContract,
  LookupResolver,
  ParamNames,
  ValidLookupResponse,
} from './types.ts'

/**
 * A lookup registered on a resource ([[0099]]): records offered as options
 * for an input. It only knows how the records are found — which fields a
 * consumer shows, what taking a record writes, and where, are each
 * consumer's own narrowing, carried on its variant.
 *
 * A lookup can declare params ([[0154]]), the same as a view: the names, in
 * the order the address tail carries their values. A consumer supplies the
 * args from the form. A lookup that declares none is complete on its own.
 *
 * The resource name, the lookup name, the declared fields and the params
 * are type parameters, so a consumer's narrowing is checked against what the
 * resolver declares. The resolver comes through `use` ([[0195]]), so a
 * reference cycle between definitions needs no annotation.
 */
export class LookupDefinition<
  Resource extends string,
  Name extends string,
  Fields extends readonly FieldBuilderContract<string, unknown, never>[],
  Params extends ParamNames = readonly [],
> {
  /** The resource this lookup belongs to. */
  readonly resource: Resource

  /** The lookup's name, unique within its resource. */
  readonly name: Name

  /** The params this lookup declares ([[0154]]), in address order. */
  readonly params: Params

  /** Runs on each request to build the lookup response; `undefined` until `use`. */
  #resolver: LookupResolver<Fields, Params> | undefined

  /** What an author said about this lookup for agents, when they said anything. */
  #agentOptions: AgentOptions | undefined

  /** Whether a request can reach this lookup without a signed-in user ([[0204]]). */
  #isPublic = false

  /**
   * Takes the resource this lookup belongs to, the lookup's name, and its
   * declared params. The resolver comes through `use` ([[0195]]).
   */
  constructor(resource: Resource, name: Name, params: Params) {
    this.resource = resource
    this.name = name
    this.params = params
  }

  /**
   * Attaches the resolver ([[0195]]). The declared fields are a type
   * parameter of the definition, and a lookup's fields come from what its
   * resolver sets, so this is the one `use` that infers: the fields come off
   * the resolver's return, which is the builder it was handed. A lookup is
   * referenced by a field's input variant and not by another resolver, so
   * the inference does not meet a cycle.
   *
   * ```ts
   * const picker = customers.lookup('picker').use(async (ctx, lookup) =>
   *   lookup.setFields(customers.pick('id', 'name')).withData(await search(ctx.searchQuery))
   * )
   * ```
   */
  use<const LookupFields extends readonly FieldBuilderContract<string, unknown, never>[]>(
    resolver: LookupResolver<LookupFields, Params>
  ): LookupDefinition<Resource, Name, LookupFields, Params> {
    if (this.#resolver !== undefined) {
      throw new E_DUPLICATE_CALLBACK(['lookup', this.name, this.resource])
    }

    this.#resolver = resolver as unknown as LookupResolver<Fields, Params>
    return this as unknown as LookupDefinition<Resource, Name, LookupFields, Params>
  }

  /** Whether `use` gave this lookup its resolver. The app checks it at load. */
  get hasCallback(): boolean {
    return this.#resolver !== undefined
  }

  /**
   * Marks this lookup public ([[0204]]). A lookup is private by default. A
   * middleware reads the flag from `ctx.isPublic`.
   *
   * ```ts
   * auth.lookup('countries').public().use(...)
   * ```
   */
  public(): this {
    this.#isPublic = true
    return this
  }

  /** Whether `public` marked this lookup public ([[0204]]). */
  get isPublic(): boolean {
    return this.#isPublic
  }

  /**
   * Makes this lookup usable by agents. The description is the opt-in: an
   * agent tool builder turns every lookup with agent options into a tool,
   * named `resource_lookup`, that a model calls with a query and the
   * lookup's params and gets the rows back. With `search` set, it is the
   * search an agent runs to find records of this resource.
   */
  setAgentOptions(options: AgentOptions): this {
    this.#agentOptions = options
    return this
  }

  /** The agent options an author gave this lookup, or `undefined` for none. */
  get agentOptions(): AgentOptions | undefined {
    return this.#agentOptions
  }

  /**
   * The tool a model calls to search through this lookup, or `undefined`
   * when the lookup has no agent options. The tool is data: the host runs it
   * through `app.handleLookup` with the input's params bound to args and
   * its `query` as the search query, and answers with the rows.
   */
  toAgentTool(): AgentTool | undefined {
    if (this.#agentOptions === undefined) {
      return undefined
    }

    return {
      name: `${this.resource}_${this.name}`,
      description: this.#agentOptions.description,
      source: { kind: 'lookup', resource: this.resource, name: this.name },
      input: toAgentInputSchema([
        ...toAgentParamKeys(this.params),
        { name: 'query', description: 'The text to search for.' },
      ]),
      mutates: false,
    }
  }

  /**
   * Resolves one query with the context the kernel created ([[0109]]), which
   * holds the search query and the args. The declared params are filled from
   * the args first, the same as a view. It then creates the builder, passes it
   * to the resolver with the context, and emits what came back filled. The
   * builder the resolver returns is the one it was handed — the return is
   * what makes the declared fields readable from the definition's type. The
   * response is a success response that contains the lookup node ([[0100]]).
   * An error response the resolver returned passes through unchanged.
   */
  async resolve(ctx: RequestContext<'lookup', Params>): Promise<ValidLookupResponse> {
    if (this.#resolver === undefined) {
      throw new E_MISSING_CALLBACK(['lookup', this.name, this.resource])
    }

    ctx.fillParams(this.params)

    const builder = new LookupBuilder()
    const returned = await this.#resolver(ctx, builder)

    if (TO_RESPONSE in returned) {
      return returned[TO_RESPONSE]()
    }

    return { kind: 'success', status: 200, node: returned[TO_NODE](ctx) }
  }
}
