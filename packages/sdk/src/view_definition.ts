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
import { RESOLVE, RESOLVE_FOR } from './symbols.ts'
import { ResolveContext } from './resolve_context.ts'
import type { ViewContext, ViewOptions, ViewResolver } from './types.ts'

/**
 * A view authored on a resource: the producer that, when run, yields a view
 * node. It is authoring-only and never crosses the wire — running it does.
 *
 * The type carries the resource name and the view id, so a cross-reference to a
 * view is checked and, in a reference cycle, can be broken with an explicit
 * annotation such as `ViewDefinition<'users', 'list'>`.
 */
export class ViewDefinition<Resource extends string, Id extends string> {
  readonly resource: Resource
  readonly id: Id
  #resolver: ViewResolver
  #options: ViewOptions

  constructor(resource: Resource, id: Id, resolver: ViewResolver, options: ViewOptions = {}) {
    this.resource = resource
    this.id = id
    this.#resolver = resolver
    this.#options = options
  }

  /**
   * Runs the view whole. Composition, then a walk that produces every zone it
   * meets. A view is a producer, so this is where data is fetched — fresh on
   * each call.
   */
  async resolve(): Promise<ViewNode> {
    const ctx = new ResolveContext(this.#request())
    const builder = await this.#compose(ctx.request)

    return builder[RESOLVE](ctx)
  }

  /**
   * Runs the view for one zone. The walk descends the composition, produces the
   * zone whose id this is, and skips every other before its callback is touched
   * ([[0056]]). The result is the bare zone node — no chrome around it, because
   * the layout is already on screen.
   *
   * `undefined` means no zone in this view carries that id, which a host answers
   * as a not-found rather than an error.
   */
  async resolveZone(zoneId: string): Promise<ZoneNode | undefined> {
    const ctx = new ResolveContext(this.#request())
    const builder = await this.#compose(ctx.request)

    return builder[RESOLVE_FOR](ctx, zoneId)
  }

  /**
   * Builds the context a request runs under. The identity comes from the
   * definition, so neither an author nor a host repeats what it already knows;
   * the rest of the request state joins here as it lands.
   */
  #request(): ViewContext {
    return { resource: this.resource, view: this.id }
  }

  /**
   * Evaluates the resolver and applies the view's authored header ([[0051]]),
   * yielding the composition tree without walking it.
   *
   * This runs on every request, partial included ([[0056]]) — composition must
   * be allowed to fetch, since a view whose zones come from the database cannot
   * declare them otherwise. It is why the guidance for authors is that anything
   * which queries belongs inside a zone rather than beside one.
   */
  async #compose(request: ViewContext) {
    const content = await this.#resolver(request)
    const builder = view(this.id).useContent(Array.isArray(content) ? content : [content])

    if (this.#options.title !== undefined) {
      builder.useTitle(this.#options.title)
    }
    if (this.#options.description !== undefined) {
      builder.useDescription(this.#options.description)
    }

    return builder
  }
}
