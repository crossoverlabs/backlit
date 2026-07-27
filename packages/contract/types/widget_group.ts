/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Widget } from './widgets.ts'

/**
 * A set of widgets that belong together ([[0057]]). It is named for the family
 * it holds and carries no chrome of its own: naming a region is a section's job,
 * and a group's whole statement is "these are one set".
 *
 * How the set is drawn follows from what the family is — self-contained,
 * equally-weighted peers — and is the renderer's alone: a wrapping grid on web,
 * a stack on mobile, a list over MCP. The node carries no layout knob, because a
 * `columns` or `scroll` property would be a screen named in the protocol
 * ([[0025]]).
 */
export type WidgetGroupNode = {
  kind: 'widget-group'
  slots: {
    content: Widget[]
  }
}
