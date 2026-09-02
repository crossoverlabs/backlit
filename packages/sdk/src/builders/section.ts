/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Condition, SectionNode, ZoneNode } from '@backlit/contract'

import { RESOLVE, RESOLVE_FOR, TO_NODE } from '../symbols.ts'
import type { ConditionBuilder } from './condition.ts'
import type { FilterBar } from '../filter_bar.ts'
import type { LinkTarget } from './link_target.ts'
import type { RequestContext } from '../request_context.ts'
import { toActionNodes, toFiltersNode, toNodes, toZoneNode } from '../utils.ts'
import type { Linkable, Nodeable, Producer, Resolvable, StateBinding } from '../types.ts'

/**
 * Builds the section node: a band of a page, holding anything a page can hold —
 * another section included — in the order it was given.
 *
 * It draws no surface. What it gives the run of content inside it is vertical
 * rhythm, and a heading when one is worth having; the surface around a thing
 * comes from putting that thing in a panel.
 *
 * The heading is a constructor argument so the common case reads as
 * `section('Basket')`, and it is optional because a band that reads as one
 * without being named does not need a name.
 */
export class SectionBuilder implements Resolvable<SectionNode> {
  /** The section's heading. */
  #title: string | undefined

  /** Line shown under the title. */
  #description: string | undefined

  /** What the section holds, in the order it renders. */
  #content: Producer[] = []

  /** What sits beside the band rather than in it. */
  #aside: Producer[] = []

  /** The section's action bar entries, in the order they render. */
  #actions: LinkTarget<Linkable, never>[] = []

  /** The binding whose filters this section shows, when one was placed. */
  #filters: StateBinding<FilterBar> | undefined

  /** The condition that reveals this section inside a form. */
  #reveal: Nodeable<Condition> | undefined

  /** The condition that enables this section inside a form. */
  #enable: Nodeable<Condition> | undefined

  /**
   * Takes the section's heading, if it has one.
   */
  constructor(title?: string) {
    this.#title = title
  }

  /**
   * Sets the line shown under the title.
   */
  setDescription(description: string) {
    this.#description = description
    return this
  }

  /**
   * Sets what the section holds, in the order given. This replaces the content,
   * so calling it twice keeps only the second list.
   */
  setContent(nodes: Producer[]) {
    this.#content = nodes
    return this
  }

  /**
   * Sets what sits beside the band rather than in it — a record's identity and
   * standing while its activity runs alongside. Whether the two end up side by
   * side is decided by whatever draws them.
   *
   * This replaces it, so calling it twice keeps only the second list.
   */
  setAside(nodes: Producer[]) {
    this.#aside = nodes
    return this
  }

  /**
   * Sets the section's action bar, in the order the entries render. The
   * section has no records, so every member of a target is authored as a
   * value — `linkTo(productCreate, { text: 'New product' })` — and each
   * entry needs text or an icon to show. This replaces the actions, so
   * calling it twice keeps only the second list.
   */
  setActions(targets: LinkTarget<Linkable, never>[]) {
    this.#actions = targets
    return this
  }

  /**
   * Places a filter bar on this section, from the binding a view or zone
   * minted — `section('Orders').setFilters(view.state.filters)`. The section
   * stores the binding and nothing else; the node is built at resolve, when
   * the context supplies the address.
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
   * Builds the section node. The heading and the line under it are left off the
   * node entirely when they were never set. Each action resolves to one
   * complete target through `toActionNodes`.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<SectionNode> {
    const actions = toActionNodes(this.#actions)

    return {
      kind: 'section',
      ...(this.#title !== undefined && { title: this.#title }),
      ...(this.#description !== undefined && { description: this.#description }),
      ...(actions.length > 0 && { actions }),
      ...(this.#reveal !== undefined && { reveal: this.#reveal[TO_NODE](ctx) }),
      ...(this.#enable !== undefined && { enable: this.#enable[TO_NODE](ctx) }),
      slots: {
        content: await toNodes(this.#content, ctx),
        ...(this.#aside.length > 0 && { aside: await toNodes(this.#aside, ctx) }),
        ...(this.#filters !== undefined && { filters: toFiltersNode(this.#filters, ctx) }),
      },
    } satisfies SectionNode
  }

  /**
   * Finds one zone among the section's content and returns it. The section node
   * itself is never built on this path, so there is nothing here to branch on.
   */
  async [RESOLVE_FOR](
    ctx: RequestContext<'view' | 'zone'>,
    zoneId: string
  ): Promise<ZoneNode | undefined> {
    return (await toZoneNode(this.#content, ctx, zoneId)) ?? toZoneNode(this.#aside, ctx, zoneId)
  }
}

/**
 * Defines a section, with a heading when it needs one.
 */
export function section(title?: string) {
  return new SectionBuilder(title)
}
