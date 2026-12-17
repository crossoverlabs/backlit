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
 * Mark the zone with its ID so the client can refresh it independently. With
 * `display: contents`, its children participate directly in the parent’s flex or
 * grid layout.
 */
export function Zone({ node }: { node: ZoneNode }): React.ReactElement {
  return (
    <div data-slot="zone" data-zone-id={node.id} className="contents">
      <Slot nodes={node.slots.content} />
    </div>
  )
}
