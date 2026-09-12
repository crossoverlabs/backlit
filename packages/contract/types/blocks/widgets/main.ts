/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { StatWidget } from './stat.ts'
import type { WidgetNode } from './widget.ts'
import type { BarListWidget } from './bar_list.ts'

/**
 * The registry of widget kinds, keyed by each kind's `kind` discriminant. A
 * widget is a block presenting one small figure: it holds its own data, has no
 * slots, and nothing sits inside it ([[0058]]).
 *
 * Widgets are a named family within the block tier rather than a tier of their
 * own, because a `widget-group`'s slot accepts `Widget[]` and cannot be written
 * unless the family is a real union ([[0057]]). It is augmented the same way
 * `Fields` and `Blocks` are ([[0018]]):
 *
 * ```ts
 * declare module '@backlit/contract' {
 *   interface Widgets {
 *     gauge: GaugeWidget
 *   }
 * }
 * ```
 */
export interface Widgets {
  'widget': WidgetNode
  'stat': StatWidget
  'bar-list': BarListWidget
}

/**
 * Every widget kind. `Block` unions this in rather than listing widget kinds
 * among its own members, so a host that merges one kind gets it in every content
 * slot at once, and a lone widget may stand in a view's content without a group
 * around it.
 */
export type Widget = Widgets[keyof Widgets]

export * from './widget.ts'
export * from './stat.ts'
export * from './bar_list.ts'
