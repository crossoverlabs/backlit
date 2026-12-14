/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { ZoneNode } from '@usebacklit/protocol'

import { Slot } from './slot.tsx'

/**
 * Renders a zone around its own slot, marked with the ID of the zone. The
 * zone makes no box of its own (`display: contents`), so its blocks lay out in
 * the flex or the grid of the parent as the other blocks do. A zone is a unit
 * of refresh, not a visual.
 */
export function Zone({ node }: { node: ZoneNode }): React.ReactElement {
  return (
    <div data-slot="zone" data-zone-id={node.id} className="contents">
      <Slot nodes={node.slots.content} />
    </div>
  )
}
