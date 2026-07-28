import type { ReactNode } from 'react'

import { Link } from '@tanstack/react-router'
import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  RefreshCwIcon,
  SearchIcon,
  SettingsIcon,
} from 'lucide-react'
import {
  Avatar,
  AvatarFallback,
  Button,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@backlit/design-system'
import { BacklitNavigation, useArea, useManifest, useZoneRefresh } from '@backlit/ui'

/*
 * A host-authored control that reloads one zone, standing in for whatever will
 * eventually drive a refresh — a filter or a sort, once zone state lands
 * ([[0022]]). Backlit ships no refresh affordance of its own; the renderer
 * exposes the seam and a host decides whether and where to draw one.
 *
 * It names the zone by identity rather than holding its node, which is what a
 * control outside the boundary has to do.
 */
function RefreshFigures() {
  const refresh = useZoneRefresh()

  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={() => void refresh({ resource: 'orders', view: 'overview', id: 'figures' })}
    >
      <RefreshCwIcon />
      Refresh figures
    </Button>
  )
}

// The account chip in the brand row. A fallback initial stands in until a real
// user is modelled on the manifest.
function AccountChip() {
  return (
    <Avatar className="size-7">
      <AvatarFallback>H</AvatarFallback>
    </Avatar>
  )
}

/*
 * The one sidebar, drawn for whichever area the address is in. It names no area:
 * the menu is whatever that area authored, and the only thing it asks is whether
 * this is the primary area — the first the app declared — which decides between
 * the brand row and a way back. An app that grows a third area needs no change
 * here.
 */
function AreaSidebar({ area, isPrimary }: { area: string; isPrimary: boolean }) {
  return (
    <Sidebar variant="inset">
      <SidebarHeader>
        {isPrimary ? (
          <div className="flex items-center gap-2 px-2 py-1">
            <span className="font-heading font-semibold text-base">Backlit</span>
            <div className="ms-auto flex items-center gap-1">
              <Button size="icon-sm" variant="ghost">
                <SearchIcon />
              </Button>
              <AccountChip />
            </div>
          </div>
        ) : (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton render={<Link to="/" />}>
                <ArrowLeftIcon />
                Back to app
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        )}
      </SidebarHeader>

      <SidebarContent>
        <BacklitNavigation menu={area} />
      </SidebarContent>

      {isPrimary ? (
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton>
                <ExternalLinkIcon />
                View public page
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={
                  <Link params={{ resource: 'preferences', view: 'list' }} to="/$resource/$view" />
                }
              >
                <SettingsIcon />
                Settings
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <p className="px-2 py-1 text-muted-foreground text-xs">Backlit v0.0.0</p>
        </SidebarFooter>
      ) : null}
    </Sidebar>
  )
}

/*
 * The host's shell, authored as the app's root route ([[0044]]). Backlit owns no
 * chrome: this composes the frame from the design system and drops Backlit's
 * manifest-driven navigation into it. The `inset` sidebar variant floats the
 * content in a rounded panel over the tinted app background.
 *
 * There is one shell and one route subtree, with the sidebar swapped by area.
 * It cannot be two router layouts: an address carries no area, so `$resource/
 * $view` is a single pattern and the router has nothing to discriminate on. The
 * area is data, so the swap happens in render.
 *
 * Because the shell never unmounts across that swap, `SidebarProvider` keeps its
 * state — collapsing the sidebar survives a trip into settings and back.
 *
 * It styles only with utility classes already present in the compiled sheet
 * ([[0047]] — the host imports one stylesheet and runs no build), so the frame
 * composes design-system components rather than reaching for arbitrary utilities.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { data: manifest } = useManifest()

  // The primary area is the first the app declared; the manifest preserves
  // authoring order. Nothing here names an area, so the set stays the server's.
  const [primary] = Object.keys(manifest?.areas ?? {})

  // Undefined until the manifest lands, and on pages that name no resource —
  // both fall to the primary area, which is what a shell should show when it has
  // nothing better to go on.
  const area = useArea() ?? primary

  return (
    <SidebarProvider>
      {area ? <AreaSidebar area={area} isPrimary={area === primary} /> : null}

      <SidebarInset>
        <header className="flex h-12 shrink-0 items-center gap-2 px-6">
          <SidebarTrigger />
          <div className="ms-auto">
            <RefreshFigures />
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 px-6 pb-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
