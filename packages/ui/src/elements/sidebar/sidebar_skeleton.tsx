/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { SidebarMenu, SidebarMenuItem, SidebarMenuSkeleton } from '@backlit/shadcn-design-system'

// Fixed keys for the placeholder rows, so React never reorders them while the
// real rows are loading.
const ROWS = ['a', 'b', 'c', 'd', 'e']

/**
 * Placeholder rows shown in the sidebar while the manifest is loading. Every
 * part of the sidebar comes from that one request, so they all finish loading
 * together and can share this.
 *
 * `rows` sets how many placeholders to draw, for a part of the sidebar that
 * needs fewer than the menu does.
 */
export function SidebarSkeleton({ rows = ROWS.length }: { rows?: number }): React.ReactElement {
  return (
    <SidebarMenu>
      {ROWS.slice(0, rows).map((row) => (
        <SidebarMenuItem key={row}>
          <SidebarMenuSkeleton showIcon />
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  )
}
