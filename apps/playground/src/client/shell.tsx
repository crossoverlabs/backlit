import type { ReactNode } from 'react'

import { ExternalLinkIcon, SearchIcon, SettingsIcon } from 'lucide-react'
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
import { BacklitNavigation } from '@backlit/ui'

/*
 * The host's shell, authored as the app's root route ([[0044]]). Backlit owns no
 * chrome: this composes the frame from the design system and drops Backlit's
 * manifest-driven navigation into it. The `inset` sidebar variant floats the
 * content in a rounded panel over the tinted app background.
 *
 * It styles only with utility classes already present in the compiled sheet
 * ([[0047]] — the host imports one stylesheet and runs no build), so the frame
 * composes design-system components rather than reaching for arbitrary utilities.
 */

// The account chip in the brand row. A fallback initial stands in until a real
// user is modelled on the manifest.
function AccountChip() {
  return (
    <Avatar className="size-7">
      <AvatarFallback>H</AvatarFallback>
    </Avatar>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <Sidebar variant="inset">
        <SidebarHeader>
          <div className="flex items-center gap-2 px-2 py-1">
            <span className="font-heading font-semibold text-base">Backlit</span>
            <div className="ms-auto flex items-center gap-1">
              <Button size="icon-sm" variant="ghost">
                <SearchIcon />
              </Button>
              <AccountChip />
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent>
          <BacklitNavigation />
        </SidebarContent>

        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton>
                <ExternalLinkIcon />
                View public page
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton>
                <SettingsIcon />
                Settings
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <p className="px-2 py-1 text-muted-foreground text-xs">Backlit v0.0.0</p>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <header className="flex h-12 shrink-0 items-center gap-2 px-6">
          <SidebarTrigger />
        </header>
        <div className="flex flex-1 flex-col gap-4 px-6 pb-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
