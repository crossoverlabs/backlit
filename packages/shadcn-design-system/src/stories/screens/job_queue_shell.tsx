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
import { ChartBarIcon, ClockIcon, GearIcon, ListBulletsIcon, MonitorIcon } from '../story_icons.tsx'

/**
 * The frame of the job queue screens. The sidebar lists the pages, not the
 * queues: with 140 queues, a list of queues in the sidebar gets too long, so
 * the Queues page is that list, and the breadcrumb shows the queue that is
 * open.
 */

type JobQueuePage = 'overview' | 'queues' | 'schedulers' | 'workers' | 'settings'

const pages = [
  { value: 'overview', label: 'Overview', icon: ChartBarIcon },
  { value: 'queues', label: 'Queues', icon: ListBulletsIcon },
  { value: 'schedulers', label: 'Schedulers', icon: ClockIcon },
  { value: 'workers', label: 'Workers', icon: MonitorIcon },
] as const

function JobQueueSidebar({ page }: { page: JobQueuePage }) {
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

function JobQueueHeader({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <ShellHeader>
      <SidebarTrigger />
      <ShellHeaderBrand>
        <span className="flex size-6 items-center justify-center rounded-md bg-white text-xs font-bold text-black">
          A
        </span>
        Acme Ops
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
          <AvatarFallback>JR</AvatarFallback>
        </Avatar>
      </ShellHeaderActions>
    </ShellHeader>
  )
}

/** A job queue screen: the shell with the page of the sidebar and the breadcrumb. */
export function JobQueueShell({
  page,
  crumbs,
  children,
}: {
  page: JobQueuePage
  crumbs: Crumb[]
  children: React.ReactNode
}) {
  return (
    <AppShell header={<JobQueueHeader crumbs={crumbs} />} sidebar={<JobQueueSidebar page={page} />}>
      {children}
    </AppShell>
  )
}
