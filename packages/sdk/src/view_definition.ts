/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewNode, ZoneNode } from '@backlit/contract'

import { view } from './builders/view.ts'
import type { ViewResolver } from './types.ts'
import { ViewContext } from './view_context.ts'
import { RESOLVE, RESOLVE_FOR } from './symbols.ts'

/**
 * A view registered on a resource.
 *
 * The resource name and the view id are type parameters, so a reference to
 * another view is checked. Break a reference cycle by writing the type out:
 * `ViewDefinition<'users', 'list'>`.
 */
export class ViewDefinition<Resource extends string, Id extends string> {
  /** The resource this view belongs to. */
  readonly resource: Resource

  /** The view's id, unique within its resource. */
  readonly id: Id

  /** Runs on each request to build the view's content. */
  #resolver: ViewResolver

  /**
   * Takes the resource this view belongs to, the view's id, and its resolver.
   */
  constructor(resource: Resource, id: Id, resolver: ViewResolver) {
    this.resource = resource
    this.id = id
    this.#resolver = resolver
  }

  /**
   * Runs the resolver and hands back the view builder, filled but not yet
   * resolved.
   */
  async #compose(ctx: ViewContext) {
    const viewBuilder = view(this.id)
    const content = await this.#resolver(ctx, viewBuilder)

    return viewBuilder.useContent(Array.isArray(content) ? content : [content])
  }

  /**
   * Resolves to a tree of nodes
   */
  async resolve(): Promise<ViewNode> {
    const ctx = new ViewContext({ resource: this.resource, view: this.id })
    const viewBuilder = await this.#compose(ctx)

    return viewBuilder[RESOLVE](ctx)
  }

  /**
   * Resolves a single zone by its id or undefined when no zone found for
   * the matching id in this view.
   */
  async resolveZone(zoneId: string): Promise<ZoneNode | undefined> {
    const ctx = new ViewContext({ resource: this.resource, view: this.id })
    const viewBuilder = await this.#compose(ctx)

    return viewBuilder[RESOLVE_FOR](ctx, zoneId)
  }
}
