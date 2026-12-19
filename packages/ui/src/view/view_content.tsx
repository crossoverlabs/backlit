/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Slot as SlotNodes } from '@usebacklit/protocol'
import type React from 'react'

import { Slot } from '../blocks/slot.tsx'

/**
 * Renders the server content of a view alongside its sibling floating status
 * overlay so blocks keep their DOM nodes, state, and focus as alerts and slow
 * indicators appear and disappear.
 */
export function ViewContent({
  content,
  overlay,
}: {
  content: SlotNodes
  overlay: React.ReactNode
}): React.ReactElement {
  return (
    <>
      <div data-slot="view-content">
        <Slot nodes={content} />
      </div>
      {overlay}
    </>
  )
}
