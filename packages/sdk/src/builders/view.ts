/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewNode, ZoneNode } from '@backlit/contract'

import { E_NO_FILTERS } from '../errors.ts'
import { toNodes, toZoneNode } from '../utils.ts'
import type { FilterBar } from '../filter_bar.ts'
import { RESOLVE, RESOLVE_FOR } from '../symbols.ts'
import type { RequestContext } from '../request_context.ts'
import type { FilterBuilderContract, FiltersBinding, Producer, Resolvable } from '../types.ts'

/**
 * Builds the view node: the root of the tree a request returns. It carries the
 * page's title and description, and everything shown on the page sits in its
 * content.
 *
 * The view is the root zone, so the filters bound to it are the page-level
 * ones: their values live in the top-level query namespace, and changing one
 * requests the complete view.
 */
export class ViewBuilder<
  Filters extends readonly FilterBuilderContract<string>[] = readonly [],
> implements Resolvable<ViewNode> {
  /** The view's name, part of its address. */
  #name: string

  /** The title shown at the top of the page. */
  #title?: string

  /** Line shown under the title. */
  #description?: string

  /** The filter bar bound to this view, when one was declared. */
  #bar: FilterBar<Filters> | undefined

  /** The minted binding, one per view, so every placement is one identity. */
  #binding: FiltersBinding<Filters> | undefined

  /** What the page shows, in the order it renders. */
  #content: Producer[] = []

  constructor(name: string, bar?: FilterBar<Filters>) {
    this.#name = name
    this.#bar = bar
  }

  /**
   * The binding: the bar this view received, under the root namespace.
   * `setFilters` places it and `ctx.parseFilters` reads it. Reading it with
   * nothing bound throws — the code is asking for filters that do not exist.
   */
  get filters(): FiltersBinding<Filters> {
    if (this.#bar === undefined) {
      throw new E_NO_FILTERS([this.#name])
    }

    this.#binding ??= { bar: this.#bar, zone: undefined }
    return this.#binding
  }

  /**
   * Sets the title shown at the top of the page.
   */
  setTitle(title: string) {
    this.#title = title
    return this
  }

  /**
   * Sets the line shown under the title.
   */
  setDescription(description: string) {
    this.#description = description
    return this
  }

  /**
   * Sets what the page shows, in the order given. This replaces the content, so
   * calling it twice keeps only the second list.
   */
  setContent(nodes: Producer[]) {
    this.#content = nodes
    return this
  }

  /**
   * Builds the view node. The title and description are left off the node
   * entirely when they were never set.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<ViewNode> {
    return {
      kind: 'view',
      resource: ctx.resource,
      name: this.#name,
      ...(ctx.args.length > 0 && { args: ctx.args }),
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
  async [RESOLVE_FOR](
    ctx: RequestContext<'view' | 'zone'>,
    zone: string
  ): Promise<ZoneNode | undefined> {
    return toZoneNode(this.#content, ctx, zone)
  }
}

/**
 * Defines a view from its name, with the filter bar bound to it when there
 * is one.
 */
export function view<Filters extends readonly FilterBuilderContract<string>[] = readonly []>(
  name: string,
  bar?: FilterBar<Filters>
) {
  return new ViewBuilder<Filters>(name, bar)
}
