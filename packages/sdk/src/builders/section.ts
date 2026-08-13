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
import type { RequestContext } from '../request_context.ts'
import { toFiltersNode, toNodes, toZoneNode } from '../utils.ts'
import type { FilterBuilderContract, FiltersBinding, Producer, Resolvable } from '../types.ts'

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

  /** The binding whose bar this section shows, when one was placed. */
  #filters: FiltersBinding<readonly FilterBuilderContract<string>[]> | undefined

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
   * Places a filter bar on this section, from the binding a view or zone
   * minted — `section('Orders').setFilters(view.filters)`. The section stores
   * the binding and nothing else; the node is built at resolve, when the
   * context supplies the address.
   */
  setFilters(binding: FiltersBinding<readonly FilterBuilderContract<string>[]>) {
    this.#filters = binding
    return this
  }

  /**
   * Builds the section node. The heading and the line under it are left off the
   * node entirely when they were never set.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<SectionNode> {
    return {
      kind: 'section',
      ...(this.#title !== undefined && { title: this.#title }),
      ...(this.#description !== undefined && { description: this.#description }),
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
