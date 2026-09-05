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
import { StatWidgetBuilder } from './stat.ts'
import { BarListWidgetBuilder } from './bar_list.ts'
import type { Producer } from '../../types.ts'

/**
 * The factory behind the `widgets` export.
 *
 * It is macroable, so a host can add a builder for its own widget kind with
 * `WidgetsFactory.macro('gauge', ...)`, declare the method's type through
 * `declare module '@backlit/sdk'`, and add the node to `Widgets`.
 *
 * `group` lives here rather than next to `section` because the node it builds
 * takes widgets and nothing else.
 */
export class WidgetsFactory extends Macroable {
  /**
   * Defines a stat from its label and formatted figure.
   */
  stat(title: string, value: string) {
    return new StatWidgetBuilder(title, value)
  }

  /**
   * Defines a bar list from the rows it ranks. The rows come first so their
   * type reaches the click callback ([[0127]]).
   */
  barList<Row extends Record<string, unknown>>(data: Row[]) {
    return new BarListWidgetBuilder(data)
  }

  /**
   * Defines a group from the widgets it holds.
   */
  group(widgets: Producer<Widget>[]) {
    return new WidgetGroupBuilder(widgets)
  }
}

/** The widget builders, and where a host's own widgets are added. */
export const widgets = new WidgetsFactory()
