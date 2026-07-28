/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import {
  SidebarMenu,
  SidebarGroup,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarGroupContent,
} from '@backlit/design-system'
import { useManifest } from '../../hooks.ts'
import { useBacklit } from '../../context.ts'
import { SidebarSkeleton } from './sidebar_skeleton.tsx'

/**
 * The menu for one area, listing the entries that area declared on the server.
 *
 * Each entry becomes a button that links to a view. An entry names the resource
 * and view it points at rather than storing a URL, so the application decides
 * what URL that becomes. No entry names an area: the area decides which menu is
 * shown, not where a link goes.
 *
 * `active` is the resource and view currently on screen, used to mark the
 * matching entry. It is compared field by field rather than as a URL.
 *
 * While the manifest loads, placeholder rows are shown. If it fails, or names no
 * such menu, nothing is drawn and the rest of the page keeps working.
 */
export function BacklitNavigation({
  menu = 'main',
  active,
}: {
  menu?: string
  active?: { resource: string; view: string }
}) {
  const { data: manifest, isPending } = useManifest()
  const { icons, link: Link } = useBacklit()

  if (isPending) {
    return (
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarSkeleton />
        </SidebarGroupContent>
      </SidebarGroup>
    )
  }

  // A menu the app never declared draws nothing, the same as a manifest that
  // failed to load. Either way the rest of the page keeps working.
  const area = manifest?.areas[menu]
  if (!area) {
    return null
  }

  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          {area.navigation.map((item) => {
            const Icon = item.icon ? icons[item.icon] : undefined
            const isActive = active?.resource === item.resource && active.view === item.view
            return (
              <SidebarMenuItem key={`${item.resource}/${item.view}`}>
                <SidebarMenuButton
                  isActive={isActive}
                  render={<Link resource={item.resource} view={item.view} />}
                >
                  {Icon ? <Icon /> : null}
                  {item.label}
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
