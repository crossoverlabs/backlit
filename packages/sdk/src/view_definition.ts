/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewNode } from '@backlit/contract'

import { TO_NODE } from './symbols.ts'
import { view } from './builders/view.ts'
import type { ViewContext, ViewResolver } from './types.ts'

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

  constructor(resource: Resource, id: Id, resolver: ViewResolver) {
    this.resource = resource
    this.id = id
    this.#resolver = resolver
  }

  /**
   * Runs the view. It evaluates the resolver against the request context, hands
   * what it returns to the view builder as the content slot, and emits the node.
   * A view is a producer, so this is where data is fetched — fresh on each call.
   */
  async resolve(ctx: ViewContext): Promise<ViewNode> {
    const content = await this.#resolver(ctx)
    return view(this.id).useContent([content])[TO_NODE]()
  }
}
