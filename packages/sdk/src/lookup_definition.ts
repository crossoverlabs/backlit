/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { TO_NODE, TO_RESPONSE } from './symbols.ts'
import { RequestContext } from './request_context.ts'
import { LookupBuilder } from './builders/lookup.ts'
import type { FieldBuilder, LookupResolver, ValidLookupResponse } from './types.ts'

/**
 * A lookup registered on a resource ([[0099]]): how the resource's records
 * are offered as options for another input. It only knows how they
 * are searched — which fields a consumer shows, what taking a record writes,
 * and where, are each consumer's own narrowing, carried on its hint.
 *
 * The resource name, the lookup name and the declared fields are type
 * parameters, so a consumer's narrowing is checked against what the resolver
 * declares. Break a reference cycle by writing the type out:
 * `LookupDefinition<'customers', 'picker', Fields>`.
 */
export class LookupDefinition<
  Resource extends string,
  Name extends string,
  Fields extends readonly FieldBuilder<string>[],
> {
  /** The resource this lookup belongs to. */
  readonly resource: Resource

  /** The lookup's name, unique within its resource. */
  readonly name: Name

  /** Runs on each request to build the lookup response. */
  #resolver: LookupResolver<Fields>

  /**
   * Takes the resource this lookup belongs to, the lookup's name, and its
   * resolver.
   */
  constructor(resource: Resource, name: Name, resolver: LookupResolver<Fields>) {
    this.resource = resource
    this.name = name
    this.#resolver = resolver
  }

  /**
   * Resolves one query: creates the builder, passes it to the
   * resolver with the context, and emits what came back filled. The builder
   * the resolver returns is the one it was handed — the return is what makes
   * the declared fields readable from the definition's type. The response is
   * a success response that contains the lookup node ([[0100]]). An error
   * response the resolver returned passes through unchanged.
   */
  async resolve(searchQuery: string): Promise<ValidLookupResponse> {
    const builder = new LookupBuilder()
    const ctx = new RequestContext<'lookup'>({
      kind: 'lookup',
      resource: this.resource,
      name: this.name,
      searchQuery,
    })
    const returned = await this.#resolver(ctx, builder)

    if (TO_RESPONSE in returned) {
      return returned[TO_RESPONSE]()
    }

    return { kind: 'success', status: 200, node: returned[TO_NODE]() }
  }
}
