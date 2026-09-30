import * as React from 'react'

import { AppShell } from '../../components/ui/app_shell.tsx'
import { Avatar, AvatarFallback } from '../../components/ui/avatar.tsx'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../../components/ui/breadcrumb.tsx'
import {
  ShellHeader,
  ShellHeaderActions,
  ShellHeaderBrand,
  ShellHeaderSearch,
} from '../../components/ui/shell_header.tsx'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from '../../components/ui/sidebar.tsx'
import { EnvelopeIcon, GearIcon, UserIcon, UsersIcon } from '../story_icons.tsx'

/**
 * The frame of the support desk screens. The sidebar lists the pages and no
 * counts: the navigation of a Backlit app comes from its manifest, and an
 * entry has no value that changes (C29). The Tickets page counts the tickets
 * in its status segments.
 */

type SupportDeskPage = 'tickets' | 'customers' | 'team' | 'settings'

const pages = [
  { value: 'tickets', label: 'Tickets', icon: EnvelopeIcon },
  { value: 'customers', label: 'Customers', icon: UsersIcon },
  { value: 'team', label: 'Team', icon: UserIcon },
] as const

function SupportDeskSidebar({ page }: { page: SupportDeskPage }) {
  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {pages.map((item) => (
                <SidebarMenuItem key={item.value}>
                  <SidebarMenuButton isActive={item.value === page} render={<a href="#" />}>
                    <item.icon />
                    {item.label}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={page === 'settings'} render={<a href="#" />}>
                  <GearIcon />
                  Settings
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}

/** One step of the breadcrumb. The last step is the page on screen and has no link. */
type Crumb = { label: string; href?: string }

function SupportDeskHeader({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <ShellHeader>
      <SidebarTrigger />
      <ShellHeaderBrand>
        <span className="flex size-6 items-center justify-center rounded-md bg-white text-xs font-bold text-black">
          A
        </span>
        Acme Support
      </ShellHeaderBrand>
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          {crumbs.map((crumb, index) => (
            <React.Fragment key={crumb.label}>
              {index > 0 ? <BreadcrumbSeparator /> : null}
              <BreadcrumbItem>
                {crumb.href === undefined ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink href={crumb.href}>{crumb.label}</BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      <ShellHeaderActions>
        <ShellHeaderSearch shortcut="⌘K" />
        <Avatar>
          <AvatarFallback>PR</AvatarFallback>
        </Avatar>
      </ShellHeaderActions>
    </ShellHeader>
  )
}

/** A support desk screen: the shell with the page of the sidebar and the breadcrumb. */
export function SupportDeskShell({
  page,
  crumbs,
  children,
}: {
  page: SupportDeskPage
  crumbs: Crumb[]
  children: React.ReactNode
}) {
  return (
    <AppShell
      header={<SupportDeskHeader crumbs={crumbs} />}
      sidebar={<SupportDeskSidebar page={page} />}
    >
      {children}
    </AppShell>
  )
}
