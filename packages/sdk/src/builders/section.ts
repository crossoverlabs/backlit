/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SectionNode, ZoneNode } from '@backlit/contract'

import { RESOLVE, RESOLVE_FOR } from '../symbols.ts'
import { resolveContent, resolveContentFor } from '../resolver.ts'
import type { ResolveContext } from '../resolve_context.ts'
import type { Composable, Resolveable } from '../types.ts'

/**
 * Builds a `section` node ([[0057]]): the chrome that names a band of a view.
 * The title is a constructor argument rather than a `use*` method because it is
 * the reason the node exists; everything else is optional. The slot takes blocks
 * of any kind, a section included, and they render in the order given.
 */
export class SectionBuilder implements Resolveable<SectionNode> {
  #title: string
  #description?: string
  #content: Composable[] = []

  static create(title: string) {
    return new SectionBuilder(title)
  }

  constructor(title: string) {
    this.#title = title
  }

  useDescription(description: string) {
    this.#description = description
    return this
  }

  useContent(nodes: Composable[]) {
    this.#content = nodes
    return this
  }

  async [RESOLVE](ctx: ResolveContext): Promise<SectionNode> {
    return {
      kind: 'section',
      title: this.#title,
      ...(this.#description !== undefined && { description: this.#description }),
      slots: {
        content: await resolveContent(this.#content, ctx),
      },
    } satisfies SectionNode
  }

  /**
   * A section emits nothing of its own on a partial request. Its chrome is
   * already on screen, so it bubbles whatever the descent found ([[0056]]) —
   * which is why there is no branch here on what kind of request this is.
   */
  async [RESOLVE_FOR](ctx: ResolveContext, zoneId: string): Promise<ZoneNode | undefined> {
    return resolveContentFor(this.#content, ctx, zoneId)
  }
}

export function section(title: string) {
  return SectionBuilder.create(title)
}
