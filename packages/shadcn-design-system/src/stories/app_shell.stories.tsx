import type { Meta, StoryObj } from '@storybook/react-vite'

import { AppShell } from '../components/ui/app_shell.tsx'
import { Avatar, AvatarFallback } from '../components/ui/avatar.tsx'
import { Badge } from '../components/ui/badge.tsx'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../components/ui/breadcrumb.tsx'
import {
  ShellHeader,
  ShellHeaderActions,
  ShellHeaderBrand,
  ShellHeaderSearch,
} from '../components/ui/shell_header.tsx'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from '../components/ui/sidebar.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.tsx'
import { GearIcon, UsersIcon } from './story_icons.tsx'

const customers = [
  { name: 'Northwind Traders', plan: 'Scale', status: 'Active' as const, mrr: '$2,400.00' },
  { name: 'Harbor & Pine', plan: 'Growth', status: 'Active' as const, mrr: '$640.00' },
  { name: 'Kestrel Labs', plan: 'Growth', status: 'Past due' as const, mrr: '$640.00' },
  { name: 'Oakline Studio', plan: 'Starter', status: 'Active' as const, mrr: '$89.00' },
  { name: 'Bluefin Logistics', plan: 'Scale', status: 'Active' as const, mrr: '$2,400.00' },
]

const statusBadgeVariant = {
  'Active': 'success',
  'Past due': 'warning',
} as const

function AppHeader() {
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
          <BreadcrumbItem>
            <BreadcrumbLink href="#">Sales</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Customers</BreadcrumbPage>
          </BreadcrumbItem>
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

function AppSidebar() {
  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Sales</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive render={<a href="#" />}>
                  <UsersIcon />
                  Customers
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton render={<a href="#" />}>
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

function CustomersTable() {
  return (
    <TableFrame>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">MRR</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map((customer) => (
            <TableRow key={customer.name}>
              <TableCell className="font-medium">{customer.name}</TableCell>
              <TableCell>{customer.plan}</TableCell>
              <TableCell>
                <Badge variant={statusBadgeVariant[customer.status]}>{customer.status}</Badge>
              </TableCell>
              <TableCell className="text-right tabular-nums">{customer.mrr}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="text-xs text-muted-foreground tabular-nums">1–5 of 1,284</p>
    </TableFrame>
  )
}

const meta = {
  title: 'UI/App Shell',
  component: AppShell,
  parameters: {
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof AppShell>

export default meta
type Story = StoryObj<typeof meta>

/**
 * The frame of a Backlit application with one sidebar item and one table.
 * The Backlit shell renders this same component and fills the slots from the
 * manifest and the view on screen.
 */
export const Default: Story = {
  args: {
    sidebar: null,
  },
  render: () => (
    <AppShell header={<AppHeader />} sidebar={<AppSidebar />}>
      <CustomersTable />
    </AppShell>
  ),
}

/**
 * The frame without the bar across the top. The sidebar starts at the top of
 * the window.
 */
export const WithoutHeader: Story = {
  args: {
    sidebar: null,
  },
  render: () => (
    <AppShell sidebar={<AppSidebar />}>
      <CustomersTable />
    </AppShell>
  ),
}
