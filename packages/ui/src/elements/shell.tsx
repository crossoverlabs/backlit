/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { AppShell } from '@backlit/shadcn-design-system'
import { useArea } from '../hooks.ts'
import { BacklitBanner } from './banner.tsx'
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
 * The page's own header is drawn here rather than by the page, because the shell
 * knows the address and the page does not. It appears only once an address is
 * known; a screen the host wrote itself gets the shell and nothing else.
 */
export function BacklitShell({
  resource,
  view,
  args,
  children,
}: {
  resource?: string
  view?: string
  /** The row on screen, when the address named one ([[0093]]). */
  args?: string[]
  children: React.ReactNode
}): React.ReactElement {
  const area = useArea(resource)
  const active = resource && view ? { resource, view } : undefined

  /* The frame, the sidebar placement and the content box come from
     `AppShell`, so the design system story shows the same frame. A theme sets
     the content box with `--bl-content-max-width`, `--bl-content-padding` and
     the `bl-shell-content` class. */
  return (
    <AppShell
      sidebar={<BacklitSidebar {...(area && { area })} {...(active && { active })} />}
      notice={
        <>
          {/* Ambient conditions sit above everything the page draws ([[0108]]),
              so a lost connection is stated wherever in the app you are. */}
          <BacklitBanner />
          {active ? (
            <BacklitPageHeader
              resource={active.resource}
              {...(args !== undefined && { args })}
              view={active.view}
            />
          ) : null}
        </>
      }
    >
      {children}
    </AppShell>
  )
}
