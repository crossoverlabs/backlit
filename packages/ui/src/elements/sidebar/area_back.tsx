/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import {
  Icon,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@backlit/shadcn-design-system'
import { useManifest } from '../../hooks.ts'
import { getAreaBack } from '../../utils.ts'
import { useBacklit } from '../../context.ts'

/**
 * The back row of an area that is not the main area ([[0185]]). The sidebar
 * draws it in the place of the brand row. It shows a back icon and the text
 * "Back to" with the label of the main area, and it is a link to the address
 * of the main area. On the collapsed rail the row shows the icon only, and the
 * tooltip has the same text.
 *
 * `getAreaBack` decides when the row applies. The row draws nothing when it
 * does not apply.
 */
export function BacklitAreaBack({ area }: { area?: string }): React.ReactElement | null {
  const { data: manifest } = useManifest()
  const { link: Link } = useBacklit()

  const back = getAreaBack(manifest?.areas, area)
  if (!back) {
    return null
  }

  const text = `Back to ${back.label}`
  return (
    <SidebarMenu className="min-w-0 flex-1">
      <SidebarMenuItem>
        <SidebarMenuButton
          tooltip={text}
          render={<Link resource={back.address.resource} view={back.address.view} />}
        >
          <Icon name="back" />
          <span>{text}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
