/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { Card } from '@backlit/shadcn-design-system'
import type { WidgetGroupNode } from '@backlit/contract'

import { BacklitNode } from '../node.tsx'

/**
 * Renders a `widget-group` node: a set of widgets shown as one strip of equal
 * figures.
 *
 * The set is the bounded thing here, not each figure, so the surface is drawn
 * once around the whole strip and the figures inside are divided by rules rather
 * than boxed apart. A dozen separate cards for a dozen numbers is what this
 * exists to avoid.
 *
 * How many sit on a row is decided here and never sent. The grid fits as many as
 * the width allows and drops to one column when a figure would overflow; a
 * different frontend could stack the same group instead.
 */
export function WidgetGroupBlock({ node }: { node: WidgetGroupNode }): React.ReactElement {
  return (
    <Card className="grid divide-border/70 p-0 max-sm:divide-y sm:divide-x [grid-template-columns:repeat(auto-fit,minmax(min(12rem,100%),1fr))]">
      {node.slots.content.map((widget, index) => {
        // A group's content is fixed per view and widgets carry no id, so the
        // index is a stable key here.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        return <BacklitNode key={index} node={widget} />
      })}
    </Card>
  )
}
