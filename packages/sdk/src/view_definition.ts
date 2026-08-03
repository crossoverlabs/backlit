/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewNode, ZoneNode } from '@backlit/contract'

import { view } from './builders/view.ts'
import type { ViewResolver } from './types.ts'
import { E_ROW_ID_REQUIRED } from './errors.ts'
import { RESOLVE, RESOLVE_FOR } from './symbols.ts'
import { RowViewContext, ViewContext } from './view_context.ts'

/**
 * A view registered on a resource.
 *
 * The resource name and the view id are type parameters, so a reference to
 * another view is checked. Break a reference cycle by writing the type out:
 * `ViewDefinition<'users', 'list'>`.
 */
export class ViewDefinition<Resource extends string, Id extends string> {
  /** The resource this view belongs to. */
  readonly resource: Resource

  /** The view's id, unique within its resource. */
  readonly id: Id

  /** Runs on each request to build the view's content. */
  #resolver: ViewResolver

  /**
   * Takes the resource this view belongs to, the view's id, and its resolver.
   */
  constructor(resource: Resource, id: Id, resolver: ViewResolver) {
    this.resource = resource
    this.id = id
    this.#resolver = resolver
  }

  /**
   * Runs the resolver and hands back the view builder, filled but not yet
   * resolved.
   */
  async #compose(ctx: ViewContext) {
    const viewBuilder = view(this.id)
    const content = await this.#resolver(ctx, viewBuilder)

    return viewBuilder.useContent(Array.isArray(content) ? content : [content])
  }

  /**
   * Whether this view is addressed with a row ([[0093]]). A collection view is
   * not; a row view is.
   *
   * It is here for the host, which reads it to judge an address before any
   * resolver runs — a row view reached without an id, and a collection view
   * reached with one, are both addresses that do not exist.
   *
   * A row view narrows this to the literal `true`, which is what tells the two
   * definitions apart. They are otherwise structurally identical, and `boolean`
   * is not assignable to `true` — so a collection view cannot be passed where a
   * row view is asked for, which is what a relation's target relies on.
   */
  get needsRow(): boolean {
    return false
  }

  /**
   * Builds the context for one request. A collection view is not addressed with
   * a row, so an id arriving here is simply carried and read by nothing.
   */
  protected context(rowId?: string): ViewContext {
    return new ViewContext({ resource: this.resource, view: this.id, ...(rowId && { rowId }) })
  }

  /**
   * Resolves to a tree of nodes, for the row named when this view is addressed
   * with one.
   */
  async resolve(rowId?: string): Promise<ViewNode> {
    const ctx = this.context(rowId)
    const viewBuilder = await this.#compose(ctx)

    return viewBuilder[RESOLVE](ctx)
  }

  /**
   * Resolves a single zone by its id or undefined when no zone found for
   * the matching id in this view.
   */
  async resolveZone(zoneId: string, rowId?: string): Promise<ZoneNode | undefined> {
    const ctx = this.context(rowId)
    const viewBuilder = await this.#compose(ctx)

    return viewBuilder[RESOLVE_FOR](ctx, zoneId)
  }
}

/**
 * A view addressed by a row ([[0093]]): `resource/view/:id` rather than
 * `resource/view`.
 *
 * It differs from a collection view in two ways and no others. Its resolver is
 * handed a `RowViewContext`, where the id is required, and it is the only kind
 * of view a relation may name — a link landing on a view that expects no row
 * would arrive with an id nothing reads.
 */
export class RowViewDefinition<Resource extends string, Id extends string> extends ViewDefinition<
  Resource,
  Id
> {
  override get needsRow(): true {
    return true
  }

  /**
   * Builds the context, refusing a request that named no row. It throws rather
   * than returning nothing because every path into a view goes through here,
   * and a resolver written for one row has no answer without one.
   */
  protected override context(rowId?: string): RowViewContext {
    if (rowId === undefined) {
      throw new E_ROW_ID_REQUIRED([this.resource, this.id])
    }

    return new RowViewContext({ resource: this.resource, view: this.id, rowId })
  }
}
