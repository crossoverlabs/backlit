/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SectionNode, ZoneNode } from '@backlit/contract'

import { toNodes, toZoneNode } from '../utils.ts'
import { RESOLVE, RESOLVE_FOR } from '../symbols.ts'
import type { ViewContext } from '../view_context.ts'
import type { Producer, Resolveable } from '../types.ts'

/**
 * Builds the section node: a named band of a page, holding anything a page can
 * hold — another section included — in the order it was given.
 *
 * The heading is a constructor argument rather than a `use*` method, since
 * naming the band is the whole reason a section exists.
 */
export class SectionBuilder implements Resolveable<SectionNode> {
  /** The section's heading. Required, since naming a band is why it exists. */
  #title: string

  /** Line shown under the title. */
  #description?: string

  /** What the section holds, in the order it renders. */
  #content: Producer[] = []

  /**
   * Takes the section's heading.
   */
  constructor(title: string) {
    this.#title = title
  }

  /**
   * Sets the line shown under the title.
   */
  useDescription(description: string) {
    this.#description = description
    return this
  }

  /**
   * Sets what the section holds, in the order given. This replaces the content,
   * so calling it twice keeps only the second list.
   */
  useContent(nodes: Producer[]) {
    this.#content = nodes
    return this
  }

  /**
   * Builds the section node. The description is left off the node entirely when
   * it was never set.
   */
  async [RESOLVE](ctx: ViewContext): Promise<SectionNode> {
    return {
      kind: 'section',
      title: this.#title,
      ...(this.#description !== undefined && { description: this.#description }),
      slots: {
        content: await toNodes(this.#content, ctx),
      },
    } satisfies SectionNode
  }

  /**
   * Finds one zone among the section's content and returns it. The section node
   * itself is never built on this path, so there is nothing here to branch on.
   */
  async [RESOLVE_FOR](ctx: ViewContext, zoneId: string): Promise<ZoneNode | undefined> {
    return toZoneNode(this.#content, ctx, zoneId)
  }
}

/**
 * Defines a section from its heading.
 */
export function section(title: string) {
  return new SectionBuilder(title)
}
