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
 * Renders a `widget-group` node: a set of widgets shown as equal tiles.
 *
 * How they are arranged is decided here, not by the server. The node says these
 * widgets belong together; this lays them out as a grid that fits as many
 * per row as the width allows. A different frontend could stack the same group
 * in a single column instead.
 *
 * `min()` on the minimum track width is what stops a tile overflowing a narrow
 * screen: below that width the grid drops to one column.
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
