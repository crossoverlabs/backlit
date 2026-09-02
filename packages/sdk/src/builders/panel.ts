/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Condition, PanelNode, Tone, ZoneNode } from '@backlit/contract'

import { RESOLVE, RESOLVE_FOR, TO_NODE } from '../symbols.ts'
import type { ConditionBuilder } from './condition.ts'
import type { FilterBar } from '../filter_bar.ts'
import type { LinkTarget } from './link_target.ts'
import type { RequestContext } from '../request_context.ts'
import { toActionNodes, toFiltersNode, toNodes, toZoneNode } from '../utils.ts'
import type { Linkable, Nodeable, Producer, Resolvable, StateBinding } from '../types.ts'

/**
 * Builds the panel node: one bounded thing on a page, holding anything a page
 * can hold in the order it was given.
 *
 * Its metadata is flat ([[0095]]) — a title, a description, a badge, a
 * footnote, each with an optional companion icon — and where the renderer puts
 * each value is the renderer's decision. A panel bounding something obvious
 * carries none of it.
 */
export class PanelBuilder implements Resolvable<PanelNode> {
  /** What names the panel. */
  #title: string | undefined

  /** An icon name beside the title. */
  #titleIcon: string | undefined

  /** A quieter line under the title. */
  #description: string | undefined

  /** An icon name beside the description. */
  #descriptionIcon: string | undefined

  /** A short qualifier to read the panel by. */
  #badge: string | undefined

  /** The meaning the badge's colour conveys. */
  #badgeTone: Tone | undefined

  /** An icon name inside the badge. */
  #badgeIcon: string | undefined

  /** A closing line under everything the panel holds. */
  #footnote: string | undefined

  /** An icon name beside the footnote. */
  #footnoteIcon: string | undefined

  /** What the panel holds, in the order it renders. */
  #content: Producer[] = []

  /** The panel's action bar entries, in the order they render. */
  #actions: LinkTarget<Linkable, never>[] = []

  /** The binding whose filters this panel shows, when one was placed. */
  #filters: StateBinding<FilterBar> | undefined

  /** The condition that reveals this panel inside a form. */
  #reveal: Nodeable<Condition> | undefined

  /** The condition that enables this panel inside a form. */
  #enable: Nodeable<Condition> | undefined

  /**
   * Takes what the panel holds, since a panel with nothing in it draws an empty
   * box.
   */
  constructor(content: Producer[]) {
    this.#content = content
  }

  /**
   * Names the panel, with an optional icon beside the name.
   */
  setTitle(text: string, options: { icon?: string } = {}) {
    this.#title = text
    this.#titleIcon = options.icon
    return this
  }

  /**
   * Sets the quieter line under the title, with an optional icon beside it.
   */
  setDescription(text: string, options: { icon?: string } = {}) {
    this.#description = text
    this.#descriptionIcon = options.icon
    return this
  }

  /**
   * Sets a short qualifier to read the panel by — draft, beta, overdue. The
   * tone is a meaning and the theme picks the colour.
   */
  setBadge(text: string, options: { tone?: Tone; icon?: string } = {}) {
    this.#badge = text
    this.#badgeTone = options.tone
    this.#badgeIcon = options.icon
    return this
  }

  /**
   * Sets the closing line under everything the panel holds — what a figure
   * excludes, where a setting takes effect, what to read next.
   */
  setFootnote(text: string, options: { icon?: string } = {}) {
    this.#footnote = text
    this.#footnoteIcon = options.icon
    return this
  }

  /**
   * Sets the panel's action bar, in the order the entries render. The panel
   * has no records, so every member of a target is authored as a value —
   * `linkTo(productEdit, [id], { text: 'Edit' })` — and each entry needs
   * text or an icon to show. This replaces the actions, so calling it twice
   * keeps only the second list.
   */
  setActions(targets: LinkTarget<Linkable, never>[]) {
    this.#actions = targets
    return this
  }

  /**
   * Places a filter bar on this panel, from the binding a view or zone minted
   * — `panel([...]).setFilters(zone.state.filters)`. The panel stores the
   * binding and nothing else; the node is built at resolve, when the context
   * supplies the address.
   */
  setFilters(binding: StateBinding<FilterBar>) {
    this.#filters = binding
    return this
  }

  /** Sets the reveal condition, replacing the previous one. */
  revealWhen<Scope>(condition: ConditionBuilder<Scope>) {
    this.#reveal = condition
    return this
  }

  /** Sets the enable condition, replacing the previous one. */
  enableWhen<Scope>(condition: ConditionBuilder<Scope>) {
    this.#enable = condition
    return this
  }

  /**
   * Builds the panel node. Anything never set is left off entirely. Each
   * action resolves to one complete target through `toActionNodes`.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<PanelNode> {
    const actions = toActionNodes(this.#actions)

    return {
      kind: 'panel',
      ...(this.#title !== undefined && { title: this.#title }),
      ...(this.#titleIcon !== undefined && { titleIcon: this.#titleIcon }),
      ...(this.#description !== undefined && { description: this.#description }),
      ...(this.#descriptionIcon !== undefined && { descriptionIcon: this.#descriptionIcon }),
      ...(this.#badge !== undefined && { badge: this.#badge }),
      ...(this.#badgeTone !== undefined && { badgeTone: this.#badgeTone }),
      ...(this.#badgeIcon !== undefined && { badgeIcon: this.#badgeIcon }),
      ...(this.#footnote !== undefined && { footnote: this.#footnote }),
      ...(this.#footnoteIcon !== undefined && { footnoteIcon: this.#footnoteIcon }),
      ...(actions.length > 0 && { actions }),
      ...(this.#reveal !== undefined && { reveal: this.#reveal[TO_NODE](ctx) }),
      ...(this.#enable !== undefined && { enable: this.#enable[TO_NODE](ctx) }),
      slots: {
        content: await toNodes(this.#content, ctx),
        ...(this.#filters !== undefined && { filters: toFiltersNode(this.#filters, ctx) }),
      },
    } satisfies PanelNode
  }

  /**
   * Finds one zone among the panel's content and returns it. The panel node
   * itself is never built on this path, so there is nothing here to branch on.
   */
  async [RESOLVE_FOR](
    ctx: RequestContext<'view' | 'zone'>,
    zone: string
  ): Promise<ZoneNode | undefined> {
    return toZoneNode(this.#content, ctx, zone)
  }
}

/**
 * Defines a panel from what it holds.
 */
export function panel(content: Producer[]) {
  return new PanelBuilder(content)
}
