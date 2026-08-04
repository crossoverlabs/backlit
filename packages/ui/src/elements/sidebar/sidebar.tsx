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
  Sidebar,
  SidebarRail,
  SidebarHeader,
  SidebarContent,
  SidebarTrigger,
} from '@backlit/design-system'
import { BacklitBrand } from './brand.tsx'
import { BacklitNavigation } from './navigation.tsx'

/**
 * The sidebar for one area: the app's brand, then that area's navigation. Both come
 * from the manifest, so an application changes what appears here by declaring it
 * on the server, not by passing anything in.
 *
 * It does not decide which area to show — that is resolved by whatever renders
 * it — and the navigation is whatever that area declared, so adding an area needs no
 * change here.
 *
 * `area` is optional because it cannot be known until the manifest arrives.
 * Without it, the brand and the navigation each draw their own loading state, so the
 * sidebar is drawn once and fills in rather than appearing all at once.
 *
 * The `inset` variant floats the page content in a rounded panel over a tinted
 * background. A host that wants a different shell builds its own sidebar
 * out of `BacklitBrand` and `BacklitNavigation`.
 *
 * The collapse button sits in the header next to the brand, which puts it inside
 * the thing it hides. `SidebarRail` is what makes that work: the sidebar slides
 * off the side of the screen when collapsed, and the rail stays on the edge to
 * bring it back.
 */
export function BacklitSidebar({
  area,
  active,
}: {
  area?: string
  active?: { resource: string; view: string }
}): React.ReactElement {
  return (
    <Sidebar variant="inset">
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <BacklitBrand />
          <SidebarTrigger className="ms-auto" />
        </div>
      </SidebarHeader>

      <SidebarContent>
        <BacklitNavigation {...(area && { area })} {...(active && { active })} />
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  )
}
