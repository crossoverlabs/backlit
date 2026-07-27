/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewNode, ZoneNode } from '@backlit/contract'

import { RESOLVE, RESOLVE_FOR } from '../symbols.ts'
import { resolveContent, resolveContentFor } from '../resolver.ts'
import type { ResolveContext } from '../resolve_context.ts'
import type { Composable, Resolveable } from '../types.ts'

/**
 * Builds a `view` node. The view is the root of the composition and is walked
 * like any other container ([[0055]]) — it holds an authored slot, so it
 * resolves rather than converts.
 */
export class ViewBuilder implements Resolveable<ViewNode> {
  #id: string
  #title?: string
  #description?: string
  #content: Composable[] = []

  static create(id: string) {
    return new ViewBuilder(id)
  }

  constructor(id: string) {
    this.#id = id
  }

  useTitle(title: string) {
    this.#title = title
    return this
  }

  useDescription(description: string) {
    this.#description = description
    return this
  }

  useContent(nodes: Composable[]) {
    this.#content = nodes
    return this
  }

  async [RESOLVE](ctx: ResolveContext): Promise<ViewNode> {
    return {
      kind: 'view',
      id: this.#id,
      ...(this.#title !== undefined && { title: this.#title }),
      ...(this.#description !== undefined && { description: this.#description }),
      slots: {
        content: await resolveContent(this.#content, ctx),
      },
    } satisfies ViewNode
  }

  /**
   * Descends for one zone and returns it bare. The view is itself the root zone
   * ([[0021]]), so a request naming the view's own id is a whole-view request
   * and goes through `RESOLVE`; this path is for the zones below it.
   */
  async [RESOLVE_FOR](ctx: ResolveContext, zoneId: string): Promise<ZoneNode | undefined> {
    return resolveContentFor(this.#content, ctx, zoneId)
  }
}

export function view(id: string) {
  return ViewBuilder.create(id)
}
