/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { BacklitNode } from '../node.tsx'
import type { WidgetGroupNode } from '@backlit/contract'

/**
 * Renders a protocol `widget-group` node ([[0057]]): a set of widgets drawn as
 * peers. The arrangement is this renderer's answer to what the family is —
 * self-contained, equally-weighted tiles — so it fills by track width rather
 * than by a column count, and the node carries no say in it. Another surface may
 * stack the same group instead.
 *
 * `min()` on the track floor is what keeps a wide tile from overflowing a narrow
 * viewport: below the floor the grid collapses to a single column.
 */
export function WidgetGroupBlock({ node }: { node: WidgetGroupNode }): React.ReactElement {
  return (
    <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(15rem,100%),1fr))]">
      {node.slots.content.map((widget, index) => {
        // A group's content is fixed per view and widgets carry no id, so the
        // index is a stable key here.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        return <BacklitNode key={index} node={widget} />
      })}
    </div>
  )
}
