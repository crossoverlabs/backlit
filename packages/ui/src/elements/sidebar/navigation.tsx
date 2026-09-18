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
  SidebarGroupLabel,
  SidebarMenuButton,
  SidebarGroupContent,
} from '@backlit/shadcn-design-system'
import { useManifest } from '../../hooks.ts'
import { getNavigationRuns } from '../../utils.ts'
import { useBacklit } from '../../context.ts'
import { SidebarSkeleton } from './sidebar_skeleton.tsx'

/**
 * The navigation for one area, listing the entries that area declared on the server.
 *
 * Each entry becomes a button that links to a view. An entry names the resource
 * and view it points at rather than storing a URL, so the host decides
 * what URL that becomes. No entry names an area: the area decides which navigation is
 * shown, not where a link goes.
 *
 * A group of the navigation draws as a sidebar group with its label. The
 * entries that are outside a group draw as one sidebar group with no label,
 * at their position in the list.
 *
 * `active` is the resource and view currently on screen, used to mark the
 * matching entry. It is compared field by field rather than as a URL.
 *
 * While the manifest loads, placeholder rows are shown. If it fails, or names no
 * such area, nothing is drawn and the rest of the page keeps working.
 */
export function BacklitNavigation({
  area = 'main',
  active,
}: {
  area?: string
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

  // An area the app never declared draws nothing, the same as a manifest that
  // failed to load. Either way the rest of the page keeps working.
  const declared = manifest?.areas[area]
  if (!declared) {
    return null
  }

  return (
    <>
      {getNavigationRuns(declared.navigation).map((run, index) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key -- A run with no label has no identity other than its position.
        <SidebarGroup key={index}>
          {run.label !== undefined ? <SidebarGroupLabel>{run.label}</SidebarGroupLabel> : null}
          <SidebarGroupContent>
            <SidebarMenu>
              {run.items.map((entry) => {
                const Icon = entry.icon ? icons[entry.icon] : undefined
                const isActive = active?.resource === entry.resource && active.view === entry.view
                return (
                  <SidebarMenuItem key={`${entry.resource}/${entry.view}`}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={entry.label}
                      render={<Link resource={entry.resource} view={entry.view} />}
                    >
                      {Icon ? <Icon /> : null}
                      <span>{entry.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  )
}
