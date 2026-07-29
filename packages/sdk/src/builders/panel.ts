/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { PanelNode, Tone, ZoneNode } from '@backlit/contract'

import { toNodes, toZoneNode } from '../utils.ts'
import { RESOLVE, RESOLVE_FOR } from '../symbols.ts'
import type { ViewContext } from '../view_context.ts'
import type { Producer, Resolveable } from '../types.ts'

/**
 * Builds the panel node: one bounded thing on a page, holding anything a page
 * can hold in the order it was given.
 *
 * It is what draws a surface, so a table or a datalist is put in one
 * rather than boxing itself. Nesting a panel in a panel boxes the same content
 * twice and is worth avoiding for that reason alone.
 *
 * The heading and the closing line are both optional, because a panel bounding
 * something obvious needs neither.
 */
export class PanelBuilder implements Resolveable<PanelNode> {
  /** What names the panel and says how to read it. */
  #header: PanelNode['header']

  /** The closing line under everything the panel holds. */
  #footer: PanelNode['footer']

  /** What the panel holds, in the order it renders. */
  #content: Producer[] = []

  /**
   * Takes what the panel holds, since a panel with nothing in it draws an empty
   * box.
   */
  constructor(content: Producer[]) {
    this.#content = content
  }

  /**
   * Names the panel, and optionally says how to read it — a quieter line under
   * the title, an icon beside it, a badge giving it a standing.
   *
   * The title comes first and the rest are options on it, so a badge with
   * nothing to qualify or an icon with nothing to sit against cannot be written.
   *
   * ```ts
   * panel(content).useHeader('Payout', { icon: 'payments', badge: { label: 'Draft', tone: 'warning' } })
   * ```
   */
  useHeader(
    title: string,
    options: {
      description?: string
      icon?: string
      badge?: { label: string; tone?: Tone }
    } = {}
  ) {
    this.#header = {
      title,
      ...(options.description !== undefined && { description: options.description }),
      ...(options.icon !== undefined && { icon: options.icon }),
      ...(options.badge !== undefined && { badge: options.badge }),
    }
    return this
  }

  /**
   * Sets the closing line under everything the panel holds — what a figure
   * excludes, where a setting takes effect, what to read next.
   *
   * The icon is an option on the text for the same reason it is on the header:
   * an icon with nothing to say is not a footer.
   */
  useFooter(text: string, options: { icon?: string } = {}) {
    this.#footer = { text, ...(options.icon !== undefined && { icon: options.icon }) }
    return this
  }

  /**
   * Builds the panel node. The heading and the closing line are left off
   * entirely when they were never set.
   */
  async [RESOLVE](ctx: ViewContext): Promise<PanelNode> {
    return {
      kind: 'panel',
      ...(this.#header !== undefined && { header: this.#header }),
      ...(this.#footer !== undefined && { footer: this.#footer }),
      slots: {
        content: await toNodes(this.#content, ctx),
      },
    } satisfies PanelNode
  }

  /**
   * Finds one zone among the panel's content and returns it. The panel node
   * itself is never built on this path, so there is nothing here to branch on.
   */
  async [RESOLVE_FOR](ctx: ViewContext, zoneId: string): Promise<ZoneNode | undefined> {
    return toZoneNode(this.#content, ctx, zoneId)
  }
}

/**
 * Defines a panel from what it holds.
 */
export function panel(content: Producer[]) {
  return new PanelBuilder(content)
}
