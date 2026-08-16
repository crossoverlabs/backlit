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
import type { RequestContext } from '../request_context.ts'
import type { ExtractStateBindings, Producer, Resolvable, StateAtoms } from '../types.ts'

/**
 * Builds the view node: the root of the tree a request returns. It carries the
 * page's title and description, and everything shown on the page sits in its
 * content.
 *
 * The view is the root scope, so the state atoms registered on it are the
 * page-level ones ([[0123]]): their values live at the view scope of each
 * keyword's group, and changing one requests the complete view.
 */
export class ViewBuilder<Atoms extends StateAtoms = {}> implements Resolvable<ViewNode> {
  /** The view's name, part of its address. */
  #name: string

  /** The title shown at the top of the page. */
  #title?: string

  /** Line shown under the title. */
  #description?: string

  /** The state atoms registered on this view, keyed by code-side handles. */
  #atoms: Atoms

  /** The minted bindings, one set per view, so every placement is one identity. */
  #bindings: ExtractStateBindings<Atoms> | undefined

  /** What the page shows, in the order it renders. */
  #content: Producer[] = []

  constructor(name: string, atoms?: Atoms) {
    this.#name = name
    this.#atoms = atoms ?? ({} as Atoms)
  }

  /**
   * The registered atoms as bindings, each under the view scope ([[0123]]).
   * Builders place a binding and `ctx.parse` reads the whole set. Only
   * registered handles compile, so a state the view never registered is a
   * type error, not a runtime one.
   */
  get state(): ExtractStateBindings<Atoms> {
    this.#bindings ??= Object.fromEntries(
      Object.entries(this.#atoms).map(([key, atom]) => [key, { atom, zone: undefined }])
    ) as ExtractStateBindings<Atoms>

    return this.#bindings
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
 * Defines a view from its name, with the state atoms registered on it when
 * there are any.
 */
export function view<Atoms extends StateAtoms = {}>(name: string, atoms?: Atoms) {
  return new ViewBuilder<Atoms>(name, atoms)
}
