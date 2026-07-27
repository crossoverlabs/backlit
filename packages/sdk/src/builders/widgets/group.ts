/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Widget, WidgetGroupNode, ZoneNode } from '@backlit/contract'

import { RESOLVE, RESOLVE_FOR } from '../../symbols.ts'
import { resolveContent, resolveContentFor } from '../../resolver.ts'
import type { ResolveContext } from '../../resolve_context.ts'
import type { Composable, Resolveable } from '../../types.ts'

/**
 * Builds a `widget-group` node ([[0057]]): a set of widgets that belong
 * together. The widgets are a constructor argument because they are the whole
 * node — a group carries no chrome, so there is nothing else to configure.
 *
 * The slot is narrowed to the widget family, which is what makes this a group of
 * widgets rather than a second way to say "section".
 */
export class WidgetGroupBuilder implements Resolveable<WidgetGroupNode> {
  #content: Composable<Widget>[]

  static create(widgets: Composable<Widget>[]) {
    return new WidgetGroupBuilder(widgets)
  }

  constructor(widgets: Composable<Widget>[]) {
    this.#content = widgets
  }

  async [RESOLVE](ctx: ResolveContext): Promise<WidgetGroupNode> {
    return {
      kind: 'widget-group',
      slots: {
        content: await resolveContent(this.#content, ctx),
      },
    } satisfies WidgetGroupNode
  }

  /**
   * A group emits nothing of its own on a partial request — it bubbles what the
   * descent found ([[0056]]), the same as any other container.
   */
  async [RESOLVE_FOR](ctx: ResolveContext, zoneId: string): Promise<ZoneNode | undefined> {
    return resolveContentFor(this.#content, ctx, zoneId)
  }
}
