/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TabNode, TabsNode, Tone, ZoneNode } from '@backlit/contract'

import { RESOLVE, RESOLVE_FOR } from '../symbols.ts'
import { toNodes, toZoneNode } from '../utils.ts'
import type { RequestContext } from '../request_context.ts'
import { E_TABS_DUPLICATE_TAB, E_TABS_EMPTY, E_TABS_UNKNOWN_INITIAL } from '../errors.ts'
import type { Producer, Resolvable } from '../types.ts'

/**
 * Builds one tab of a tabs block ([[0174]]): a name, a title, and what the
 * tab holds. A tab is not a block, so it is not a producer: only a tabs
 * block resolves it, and it never sits in a content slot on its own.
 */
export class TabBuilder {
  /** The stable name the block opens the tab by. */
  readonly name: string

  /** The text on the tab. */
  #title: string

  /** An icon name beside the title. */
  #icon: string | undefined

  /** A count beside the title. */
  #count: number | undefined

  /** The meaning the count's colour conveys. */
  #countTone: Tone | undefined

  /** Whether the count draws as a badge. */
  #countVariant: 'badge' | undefined

  /** What the tab holds, in the order it renders. */
  #content: Producer[] = []

  /** Takes the two required members. Use `tab()` rather than constructing directly. */
  constructor(name: string, title: string) {
    this.name = name
    this.#title = title
  }

  /**
   * Names the icon to draw beside the title. The client's registry decides
   * what it looks like, so this is a name and never an image.
   */
  setIcon(name: string) {
    this.#icon = name
    return this
  }

  /**
   * Sets the count beside the title. The renderer formats it in the client's
   * locale. The tone is a meaning and the theme picks the colour; `badge`
   * draws the count as a pill instead of muted text.
   */
  setCount(count: number, options: { tone?: Tone; variant?: 'badge' } = {}) {
    this.#count = count
    this.#countTone = options.tone
    this.#countVariant = options.variant
    return this
  }

  /**
   * Sets what the tab holds. Any block, and a zone. This replaces the
   * content.
   */
  setContent(nodes: Producer[]) {
    this.#content = nodes
    return this
  }

  /**
   * Builds the tab node with its content resolved.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<TabNode> {
    return {
      name: this.name,
      title: this.#title,
      ...(this.#icon !== undefined && { icon: this.#icon }),
      ...(this.#count !== undefined && { count: this.#count }),
      ...(this.#countTone !== undefined && { countTone: this.#countTone }),
      ...(this.#countVariant !== undefined && { countVariant: this.#countVariant }),
      slots: { content: await toNodes(this.#content, ctx) },
    } satisfies TabNode
  }

  /**
   * Finds one zone among the tab's content and returns it.
   */
  async [RESOLVE_FOR](
    ctx: RequestContext<'view' | 'zone'>,
    zone: string
  ): Promise<ZoneNode | undefined> {
    return toZoneNode(this.#content, ctx, zone)
  }
}

/**
 * Builds the tabs block ([[0174]]): a container of named tabs, each holding
 * any block. The tabs are the constructor argument, since the block is
 * nothing without them. The active tab is the renderer's local state, so
 * the block carries no address and no state member.
 */
export class TabsBuilder implements Resolvable<TabsNode> {
  /** The tabs, in the order they render. */
  #tabs: TabBuilder[]

  /** The tab that opens first. */
  #initial: string | undefined

  /** Whether the tabs stretch across the list or hug their content. */
  #width: TabsNode['width']

  /** Smaller tabs. */
  #density: TabsNode['density']

  /** Takes the tabs. Use `tabs()` rather than constructing directly. */
  constructor(items: TabBuilder[]) {
    this.#tabs = items
  }

  /** Sets the tab that opens first. Absent, the first one opens. */
  setInitial(name: string) {
    this.#initial = name
    return this
  }

  /** Sets whether the tabs stretch across the list or hug their content. */
  setWidth(width: NonNullable<TabsNode['width']>) {
    this.#width = width
    return this
  }

  /** Sets smaller tabs, for a header that must not dominate. */
  setDensity(density: NonNullable<TabsNode['density']>) {
    this.#density = density
    return this
  }

  /**
   * Checks the tabs: at least one, no two with one name, and an `initial`
   * that names one of them. Each failure is a wrong block, and throws so it
   * fails when the page is opened in development.
   */
  #check(): void {
    if (this.#tabs.length === 0) {
      throw new E_TABS_EMPTY()
    }

    const seen = new Set<string>()
    for (const item of this.#tabs) {
      if (seen.has(item.name)) {
        throw new E_TABS_DUPLICATE_TAB([item.name])
      }
      seen.add(item.name)
    }

    if (this.#initial !== undefined && !seen.has(this.#initial)) {
      throw new E_TABS_UNKNOWN_INITIAL([this.#initial])
    }
  }

  /**
   * Builds the tabs node with every tab resolved. Anything never set is left
   * off entirely.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<TabsNode> {
    this.#check()

    return {
      kind: 'tabs',
      ...(this.#initial !== undefined && { initial: this.#initial }),
      ...(this.#width !== undefined && { width: this.#width }),
      ...(this.#density !== undefined && { density: this.#density }),
      slots: {
        tabs: await Promise.all(this.#tabs.map((item) => item[RESOLVE](ctx))),
      },
    } satisfies TabsNode
  }

  /**
   * Finds one zone among the tabs' content and returns it. The block itself
   * is never built on this path, and a tab that does not hold the zone is
   * not resolved.
   */
  async [RESOLVE_FOR](
    ctx: RequestContext<'view' | 'zone'>,
    zone: string
  ): Promise<ZoneNode | undefined> {
    for (const item of this.#tabs) {
      const found = await item[RESOLVE_FOR](ctx, zone)
      if (found !== undefined) {
        return found
      }
    }

    return undefined
  }
}

/**
 * Defines one tab from its name and its title.
 */
export function tab(name: string, title: string) {
  return new TabBuilder(name, title)
}

/**
 * Defines a tabs block from the tabs it holds.
 */
export function tabs(items: TabBuilder[]) {
  return new TabsBuilder(items)
}
