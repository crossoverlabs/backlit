/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { SidebarInset, SidebarProvider } from '@backlit/design-system'
import { useArea } from '../hooks.ts'
import { BacklitSidebar } from './sidebar/main.ts'
import { BacklitPageHeader } from './page_header.tsx'

/**
 * The shell every Backlit screen sits in: a sidebar, and the page content beside
 * it. An application renders this around its own page outlet and passes only
 * which resource and view are currently on screen.
 *
 * Those two values are the whole input. Which area the sidebar shows, which navigation
 * it lists and which entry is marked current all follow from them and the
 * manifest.
 *
 * There is one sidebar for the whole app, and it changes as you move between
 * areas rather than being a different layout per area. Because it is never
 * unmounted, a collapsed sidebar stays collapsed as you move around.
 *
 * The sidebar is always rendered, even before the manifest arrives, so it draws
 * its loading state and settles in place. Mounting it only once the manifest
 * landed would make the whole sidebar appear a moment after the page.
 *
 * The page's own header is drawn here rather than by the page, so it holds still
 * while the content scrolls under it. It appears only once an address is known;
 * a screen the host wrote itself gets the shell and nothing else.
 */
export function BacklitShell({
  resource,
  view,
  params,
  children,
}: {
  resource?: string
  view?: string
  /** The row on screen, when the address named one ([[0093]]). */
  params?: string[]
  children: React.ReactNode
}): React.ReactElement {
  const area = useArea(resource)
  const active = resource && view ? { resource, view } : undefined

  return (
    <SidebarProvider>
      <BacklitSidebar {...(area && { area })} {...(active && { active })} />

      <SidebarInset>
        {active ? (
          <BacklitPageHeader
            resource={active.resource}
            {...(params !== undefined && { params })}
            view={active.view}
          />
        ) : null}
        <div className="flex flex-1 flex-col gap-4 p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
