/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Widget, WidgetGroupNode } from '@backlit/contract'

import { RESOLVE } from '../../symbols.ts'
import { toNodes } from '../../utils.ts'
import type { RequestContext } from '../../request_context.ts'
import type { Producer, Resolvable } from '../../types.ts'

/**
 * Builds the widget group node: a row of widgets that belong together.
 *
 * A group takes widgets and nothing else, which is what separates it from a
 * section. It has no heading of its own either, so the widgets are a constructor
 * argument — they are the whole node.
 */
export class WidgetGroupBuilder implements Resolvable<WidgetGroupNode> {
  /** The widgets in the group, in the order they render. */
  #content: Producer<Widget>[]

  /**
   * Takes the widgets the group holds.
   */
  constructor(widgets: Producer<Widget>[]) {
    this.#content = widgets
  }

  /**
   * Builds the widget group node.
   */
  async [RESOLVE](ctx: RequestContext<'view' | 'zone'>): Promise<WidgetGroupNode> {
    return {
      kind: 'widget-group',
      slots: {
        content: await toNodes(this.#content, ctx),
      },
    } satisfies WidgetGroupNode
  }
}
