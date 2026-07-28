/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { Link, useLocation } from '@tanstack/react-router'

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
} from '@backlit/design-system'
import { useManifest } from '../hooks.ts'
import { useBacklit } from '../context.ts'
import type { BacklitNavigationProps } from '../types.ts'

// Fixed placeholder rows for the loading state — stable keys, no reordering.
const SKELETON_ROWS = ['a', 'b', 'c', 'd', 'e']

/**
 * One area's manifest-driven navigation, rendered with the coss sidebar menu.
 * Each entry becomes a menu button that renders a router link — the destination
 * is built from the entry's identity (resource and view), never a stored URL,
 * and it carries no area in it: an area is what a shell shows, not where an
 * address points. While the manifest loads the menu shows skeleton rows; if it
 * fails the nav renders nothing, leaving the rest of the shell alive.
 */
export function BacklitNavigation({ menu = 'main' }: BacklitNavigationProps) {
  const { data: manifest, isPending } = useManifest()
  const { icons } = useBacklit()
  const { pathname } = useLocation()

  if (isPending) {
    return (
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            {SKELETON_ROWS.map((row) => (
              <SidebarMenuItem key={row}>
                <SidebarMenuSkeleton />
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    )
  }

  // A menu the app never declared renders nothing, the same as a failed
  // manifest: the rest of the shell stays alive either way.
  const area = manifest?.areas[menu]
  if (!area) {
    return null
  }

  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          {area.navigation.map((item) => {
            const to = `/${item.resource}/${item.view}`
            const Icon = item.icon ? icons[item.icon] : undefined
            return (
              <SidebarMenuItem key={to}>
                <SidebarMenuButton isActive={pathname === to} render={<Link to={to} />}>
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
