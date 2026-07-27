/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewNode } from '@backlit/contract'

import { RESOLVE } from './symbols.ts'
import { view } from './builders/view.ts'
import type { ViewContext, ViewOptions, ViewResolver } from './types.ts'

/**
 * A view authored on a resource: the producer that, when run, yields a view
 * node. It is authoring-only and never crosses the wire — running it does.
 *
 * The type carries the resource name and the view id, so a cross-reference to a
 * view is checked and, in a reference cycle, can be broken with an explicit
 * annotation such as `ViewDefinition<'users', 'list'>`.
 */
export class ViewDefinition<Resource extends string, Id extends string> {
  readonly resource: Resource
  readonly id: Id
  #resolver: ViewResolver
  #options: ViewOptions

  constructor(resource: Resource, id: Id, resolver: ViewResolver, options: ViewOptions = {}) {
    this.resource = resource
    this.id = id
    this.#resolver = resolver
    this.#options = options
  }

  /**
   * Runs the view. It evaluates the resolver against the request context, hands
   * what it returns to the view builder as the content slot, applies the view's
   * authored header ([[0051]]), and walks the composition to the node. A view is
   * a producer, so this is where data is fetched — fresh on each call.
   */
  async resolve(ctx: ViewContext): Promise<ViewNode> {
    const content = await this.#resolver(ctx)
    const builder = view(this.id).useContent(Array.isArray(content) ? content : [content])

    if (this.#options.title !== undefined) {
      builder.useTitle(this.#options.title)
    }
    if (this.#options.description !== undefined) {
      builder.useDescription(this.#options.description)
    }

    return builder[RESOLVE](ctx)
  }
}
