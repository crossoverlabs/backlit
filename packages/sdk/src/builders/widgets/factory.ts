/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'
import type { Widget } from '@backlit/contract'

import { WidgetGroupBuilder } from './group.ts'
import type { Producer } from '../../types.ts'

/**
 * The factory behind the `widgets` export. A widget itself is defined with
 * `widget()`, and a chart with `charts.*` ([[0172]]); what is left here is
 * the group, which takes widgets and nothing else.
 *
 * It is macroable, as the other factories are, so a host can add a method
 * of its own with `WidgetsFactory.macro(...)`.
 */
export class WidgetsFactory extends Macroable {
  /**
   * Defines a group from the widgets it holds.
   */
  group(widgets: Producer<Widget>[]) {
    return new WidgetGroupBuilder(widgets)
  }
}

/** The widget group builder, and where a host's own methods are added. */
export const widgets = new WidgetsFactory()
