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
import type { Composable } from '../../types.ts'

/**
 * The factory behind the `widgets` export. It is macroable in the same way as
 * `FieldsFactory`: a host registers a builder for a custom widget kind with
 * `WidgetsFactory.macro('gauge', ...)` and merges the method's type via
 * `declare module '@backlit/sdk'`, alongside merging the node into `Widgets`.
 *
 * `group` sits here rather than beside `section` because the container it builds
 * is named for this family and accepts nothing else ([[0057]]).
 */
export class WidgetsFactory extends Macroable {
  stat(title: string, value: string) {
    return new StatWidgetBuilder(title, value)
  }

  group(widgets: Composable<Widget>[]) {
    return new WidgetGroupBuilder(widgets)
  }
}

export const widgets = new WidgetsFactory()
