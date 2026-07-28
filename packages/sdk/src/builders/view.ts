/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewNode, ZoneNode } from '@backlit/contract'

import { toNodes, toZoneNode } from '../utils.ts'
import { RESOLVE, RESOLVE_FOR } from '../symbols.ts'
import type { ViewContext } from '../view_context.ts'
import type { Producer, Resolveable } from '../types.ts'

/**
 * Builds the view node: the root of the tree a request returns. It carries the
 * page's title and description, and everything shown on the page sits in its
 * content.
 */
export class ViewBuilder implements Resolveable<ViewNode> {
  /** The view's id, which is how a request addresses it. */
  #id: string

  /** Heading shown at the top of the page. */
  #title?: string

  /** Line shown under the title. */
  #description?: string

  /** What the page shows, in the order it renders. */
  #content: Producer[] = []

  constructor(id: string) {
    this.#id = id
  }

  /**
   * Sets the heading shown at the top of the page.
   */
  useTitle(title: string) {
    this.#title = title
    return this
  }

  /**
   * Sets the line shown under the title.
   */
  useDescription(description: string) {
    this.#description = description
    return this
  }

  /**
   * Sets what the page shows, in the order given. This replaces the content, so
   * calling it twice keeps only the second list.
   */
  useContent(nodes: Producer[]) {
    this.#content = nodes
    return this
  }

  /**
   * Builds the view node. The title and description are left off the node
   * entirely when they were never set.
   */
  async [RESOLVE](ctx: ViewContext): Promise<ViewNode> {
    return {
      kind: 'view',
      id: this.#id,
      ...(this.#title !== undefined && { title: this.#title }),
      ...(this.#description !== undefined && { description: this.#description }),
      slots: {
        content: await toNodes(this.#content, ctx),
      },
    } satisfies ViewNode
  }

  /**
   * Finds one zone somewhere in the page's content and returns it. The view node
   * itself is never built on this path.
   */
  async [RESOLVE_FOR](ctx: ViewContext, zoneId: string): Promise<ZoneNode | undefined> {
    return toZoneNode(this.#content, ctx, zoneId)
  }
}

/**
 * Defines a view from its id.
 */
export function view(id: string) {
  return new ViewBuilder(id)
}
