import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import {
  CaretDownIcon,
  ChartBarIcon,
  FolderIcon,
  GearIcon,
  HouseIcon,
  PlusIcon,
  SignOutIcon,
  UploadIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
} from "@phosphor-icons/react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"

const teamMembers = [
  { name: "Jane Cooper", email: "jane.cooper@backlit.com", initials: "JC", image: "https://picsum.photos/seed/jane-cooper/96/96", role: "Admin", status: "Active" as const, hours: "32h" },
  { name: "John Smith", email: "john.smith@backlit.com", initials: "JS", image: "https://picsum.photos/seed/john-smith/96/96", role: "Editor", status: "Active" as const, hours: "28h" },
  { name: "Esther Howard", email: "esther.howard@backlit.com", initials: "EH", role: "Viewer", status: "Invited" as const, hours: "—" },
  { name: "Robert Fox", email: "robert.fox@backlit.com", initials: "RF", image: "https://picsum.photos/seed/robert-fox/96/96", role: "Editor", status: "Active" as const, hours: "24h" },
]

const statusBadgeVariant = {
  Active: "success",
  Invited: "warning",
} as const

function MemberStatusBadge({
  status,
}: {
  status: keyof typeof statusBadgeVariant
}) {
  return <Badge variant={statusBadgeVariant[status]}>{status}</Badge>
}

const settingsSubItems = [
  { label: "General", isActive: true },
  { label: "Billing", isActive: false },
  { label: "Notifications", isActive: false },
]

function ActionsSettingsItem() {
  const { state, isMobile } = useSidebar()
  const isCollapsed = state === "collapsed" && !isMobile

  if (isCollapsed) {
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<SidebarMenuButton tooltip="Settings" />}
          >
            <GearIcon />
            <span>Settings</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-40 rounded-lg"
            side="right"
            align="start"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              {settingsSubItems.map((item) => (
                <DropdownMenuItem key={item.label}>{item.label}</DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    )
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton href="#" tooltip="Settings">
        <GearIcon />
        <span>Settings</span>
      </SidebarMenuButton>
      <SidebarMenuSub>
        {settingsSubItems.map((item) => (
          <SidebarMenuSubItem key={item.label}>
            <SidebarMenuSubButton isActive={item.isActive}>
              {item.label}
            </SidebarMenuSubButton>
          </SidebarMenuSubItem>
        ))}
      </SidebarMenuSub>
    </SidebarMenuItem>
  )
}

function SidebarBrandRow() {
  const { state, isMobile } = useSidebar()
  const showTrigger = state === "expanded" && !isMobile

  return (
    <div className="flex items-center gap-1">
      <SidebarMenu className="min-w-0 flex-1">
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <SidebarMenuButton
                  size="lg"
                  className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
                />
              }
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <ChartBarIcon />
              </div>
              <div className="flex min-w-0 items-center gap-1 text-sm">
                <span className="truncate font-medium text-foreground">Backlit</span>
                <CaretDownIcon className="size-3.5 shrink-0 opacity-70" />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="min-w-40 rounded-lg"
              align="start"
              side="bottom"
              sideOffset={4}
            >
              <DropdownMenuGroup>
                <DropdownMenuItem>
                  <UserIcon data-icon="inline-start" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive">
                  <SignOutIcon data-icon="inline-start" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
      {showTrigger && <SidebarTrigger className="shrink-0" />}
    </div>
  )
}

function DashboardHeader() {
  const { state, isMobile } = useSidebar()
  const showTrigger = state === "collapsed" || isMobile

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b px-6">
      {showTrigger && <SidebarTrigger className="-ml-1" />}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem className="hidden md:block">
            <BreadcrumbLink href="#">Dashboard</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>/</BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>Overview</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  )
}

function TeamMembersTable() {
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])

  const allSelected =
    teamMembers.length > 0 && selectedMembers.length === teamMembers.length

  function toggleAll(checked: boolean) {
    setSelectedMembers(checked ? teamMembers.map((member) => member.name) : [])
  }

  function toggleMember(name: string, checked: boolean) {
    setSelectedMembers((current) =>
      checked ? [...current, name] : current.filter((member) => member !== name)
    )
  }

  return (
    <Table bordered striped>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              checked={allSelected}
              onCheckedChange={(checked) => toggleAll(checked === true)}
              aria-label="Select all members"
            />
          </TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Hours</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {teamMembers.map((member) => {
          const isSelected = selectedMembers.includes(member.name)

          return (
            <TableRow
              key={member.name}
              data-state={isSelected ? "selected" : undefined}
            >
              <TableCell>
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={(checked) =>
                    toggleMember(member.name, checked === true)
                  }
                  aria-label={`Select ${member.name}`}
                />
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar>
                    {"image" in member && member.image ? (
                      <AvatarImage src={member.image} alt={member.name} />
                    ) : null}
                    <AvatarFallback>{member.initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium">{member.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {member.email}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell>{member.role}</TableCell>
              <TableCell>
                <MemberStatusBadge status={member.status} />
              </TableCell>
              <TableCell className="text-right">{member.hours}</TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

function SidebarLayout({
  collapsible = "offcanvas",
  variant = "sidebar",
  defaultOpen = true,
  showSubmenu = false,
  loading = false,
}: {
  collapsible?: "offcanvas" | "icon" | "none"
  variant?: "sidebar" | "floating" | "inset"
  defaultOpen?: boolean
  showSubmenu?: boolean
  loading?: boolean
}) {
  return (
    <SidebarProvider defaultOpen={defaultOpen}>
        <Sidebar collapsible={collapsible} variant={variant}>
          <SidebarHeader>
            <SidebarBrandRow />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Application</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {loading ? (
                    <>
                      <SidebarMenuItem>
                        <SidebarMenuSkeleton showIcon />
                      </SidebarMenuItem>
                      <SidebarMenuItem>
                        <SidebarMenuSkeleton showIcon />
                      </SidebarMenuItem>
                      <SidebarMenuItem>
                        <SidebarMenuSkeleton showIcon />
                      </SidebarMenuItem>
                    </>
                  ) : (
                    <>
                      <SidebarMenuItem>
                        <SidebarMenuButton isActive href="#" tooltip="Home">
                          <HouseIcon />
                          <span>Home</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                      <SidebarMenuItem>
                        <SidebarMenuButton href="#" tooltip="Projects">
                          <FolderIcon />
                          <span>Projects</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                      <SidebarMenuItem>
                        <SidebarMenuButton href="#" tooltip="Team">
                          <UsersIcon />
                          <span>Team</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                      {showSubmenu && (
                        <SidebarMenuItem>
                          <SidebarMenuButton href="#" tooltip="Settings">
                            <GearIcon />
                            <span>Settings</span>
                          </SidebarMenuButton>
                          <SidebarMenuSub>
                            <SidebarMenuSubItem>
                              <SidebarMenuSubButton isActive>
                                General
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                            <SidebarMenuSubItem>
                              <SidebarMenuSubButton>Billing</SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                            <SidebarMenuSubItem>
                              <SidebarMenuSubButton>Notifications</SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          </SidebarMenuSub>
                        </SidebarMenuItem>
                      )}
                    </>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            <SidebarGroup>
              <SidebarGroupLabel>Actions</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton href="#" tooltip="Invite member">
                      <UserPlusIcon />
                      <span>Invite Member</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton href="#" tooltip="Import data">
                      <UploadIcon />
                      <span>Import Data</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <ActionsSettingsItem />
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarRail />
        </Sidebar>
        <SidebarInset>
          <DashboardHeader />
          <main className="flex flex-1 flex-col p-6">
            <Card className="w-full">
              <CardHeader>
                <CardTitle>Team Members</CardTitle>
                <CardDescription>
                  Manage access and track activity for your workspace.
                </CardDescription>
                <CardAction>
                  <Button size="sm">
                    <PlusIcon data-icon="inline-start" />
                    Add member
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent>
                <TeamMembersTable />
              </CardContent>
              <CardFooter className="flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  Showing 1–4 of 24 members
                </p>
                <Pagination className="mx-0 w-auto justify-end">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious href="#" aria-disabled className="pointer-events-none opacity-50" />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationLink href="#" isActive>
                        1
                      </PaginationLink>
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationLink href="#">2</PaginationLink>
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationLink href="#">3</PaginationLink>
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationEllipsis />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationLink href="#">6</PaginationLink>
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext href="#" />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </CardFooter>
            </Card>
          </main>
        </SidebarInset>
      </SidebarProvider>
  )
}

const meta = {
  title: "UI/Sidebar",
  component: SidebarProvider,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof SidebarProvider>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => <SidebarLayout />,
}

export const IconCollapsible: Story = {
  render: () => <SidebarLayout collapsible="icon" defaultOpen={true} />,
}

export const Collapsed: Story = {
  render: () => <SidebarLayout collapsible="icon" defaultOpen={false} />,
}

export const Inset: Story = {
  render: () => <SidebarLayout variant="inset" />,
}

export const WithSubmenu: Story = {
  render: () => <SidebarLayout showSubmenu />,
}

export const Loading: Story = {
  render: () => <SidebarLayout loading />,
}
