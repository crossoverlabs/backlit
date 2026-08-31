import type { Meta, StoryObj } from "@storybook/react-vite"
import { useMemo, useState } from "react"
import {
  CaretDownIcon,
  ChartBarIcon,
  FolderIcon,
  FunnelIcon,
  GearIcon,
  HouseIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  SignOutIcon,
  UploadIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
} from "@phosphor-icons/react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const teamMembers = [
  {
    name: "Jane Cooper",
    email: "jane.cooper@backlit.com",
    initials: "JC",
    image: "https://picsum.photos/seed/jane-cooper/96/96",
    role: "Admin",
    status: "Active" as const,
    hours: "32h",
  },
  {
    name: "John Smith",
    email: "john.smith@backlit.com",
    initials: "JS",
    image: "https://picsum.photos/seed/john-smith/96/96",
    role: "Editor",
    status: "Active" as const,
    hours: "28h",
  },
  {
    name: "Esther Howard",
    email: "esther.howard@backlit.com",
    initials: "EH",
    role: "Viewer",
    status: "Invited" as const,
    hours: "—",
  },
  {
    name: "Robert Fox",
    email: "robert.fox@backlit.com",
    initials: "RF",
    image: "https://picsum.photos/seed/robert-fox/96/96",
    role: "Editor",
    status: "Active" as const,
    hours: "24h",
  },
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
            <BreadcrumbPage>Team</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  )
}

function FilterPopover({
  search,
  role,
  status,
  onSearchChange,
  onRoleChange,
  onStatusChange,
  onReset,
}: {
  search: string
  role: string
  status: string
  onSearchChange: (value: string) => void
  onRoleChange: (value: string) => void
  onStatusChange: (value: string) => void
  onReset: () => void
}) {
  const hasFilters = search.length > 0 || role !== "all" || status !== "all"
  const activeFilterCount =
    (search.length > 0 ? 1 : 0) +
    (role !== "all" ? 1 : 0) +
    (status !== "all" ? 1 : 0)

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            aria-label="Open filters"
          />
        }
      >
        <FunnelIcon data-icon="inline-start" />
        Filters
        {activeFilterCount > 0 ? (
          <Badge variant="secondary" className="ml-0.5">
            {activeFilterCount}
          </Badge>
        ) : null}
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="layout-search">Search</FieldLabel>
            <InputGroup>
              <InputGroupAddon align="inline-start">
                <InputGroupText>
                  <MagnifyingGlassIcon />
                </InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                id="layout-search"
                placeholder="Search by name or email..."
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
              />
            </InputGroup>
          </Field>
          <div className="flex gap-4">
            <Field className="min-w-0 flex-1">
              <FieldLabel htmlFor="layout-role">Role</FieldLabel>
              <Select
                value={role}
                onValueChange={(value) => onRoleChange(value ?? "all")}
              >
                <SelectTrigger id="layout-role" className="w-full">
                  <SelectValue placeholder="All roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All roles</SelectItem>
                    <SelectItem value="Admin">Admin</SelectItem>
                    <SelectItem value="Editor">Editor</SelectItem>
                    <SelectItem value="Viewer">Viewer</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field className="min-w-0 flex-1">
              <FieldLabel htmlFor="layout-status">Status</FieldLabel>
              <Select
                value={status}
                onValueChange={(value) => onStatusChange(value ?? "all")}
              >
                <SelectTrigger id="layout-status" className="w-full">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Invited">Invited</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </div>
        </FieldGroup>
        {hasFilters ? (
          <Button onClick={onReset}>
            Reset filters
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}

function AddMemberDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>
        <PlusIcon data-icon="inline-start" />
        Add member
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add member</DialogTitle>
          <DialogDescription>
            Invite a new member to your workspace.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="add-member-name">Name</FieldLabel>
            <Input id="add-member-name" placeholder="Jane Cooper" autoComplete="name" />
          </Field>
          <Field>
            <FieldLabel htmlFor="add-member-email">Email</FieldLabel>
            <Input
              id="add-member-email"
              type="email"
              placeholder="jane.cooper@backlit.com"
              autoComplete="email"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="add-member-role">Role</FieldLabel>
            <Select defaultValue="Viewer">
              <SelectTrigger id="add-member-role" className="w-full">
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="Admin">Admin</SelectItem>
                  <SelectItem value="Editor">Editor</SelectItem>
                  <SelectItem value="Viewer">Viewer</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </FieldGroup>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button type="submit">Add member</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function TeamMembersTable({ members }: { members: typeof teamMembers }) {
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])

  const allSelected =
    members.length > 0 && selectedMembers.length === members.length

  function toggleAll(checked: boolean) {
    setSelectedMembers(checked ? members.map((member) => member.name) : [])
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
        {members.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
              No members match the current filters.
            </TableCell>
          </TableRow>
        ) : (
          members.map((member) => {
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
          })
        )}
      </TableBody>
    </Table>
  )
}

function DashboardLayout() {
  const [search, setSearch] = useState("")
  const [role, setRole] = useState("all")
  const [status, setStatus] = useState("all")

  const searchedMembers = useMemo(() => {
    const query = search.trim().toLowerCase()

    return teamMembers.filter((member) => {
      const matchesSearch =
        query.length === 0 ||
        member.name.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query)
      const matchesRole = role === "all" || member.role === role

      return matchesSearch && matchesRole
    })
  }, [search, role])

  const filteredMembers = useMemo(
    () =>
      searchedMembers.filter(
        (member) => status === "all" || member.status === status
      ),
    [searchedMembers, status]
  )

  const statusCounts = useMemo(
    () => ({
      all: searchedMembers.length,
      Active: searchedMembers.filter((member) => member.status === "Active")
        .length,
      Invited: searchedMembers.filter((member) => member.status === "Invited")
        .length,
    }),
    [searchedMembers]
  )

  function resetFilters() {
    setSearch("")
    setRole("all")
    setStatus("all")
  }

  return (
    <SidebarProvider defaultOpen>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarBrandRow />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Application</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton href="#" tooltip="Home">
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
                  <SidebarMenuButton isActive href="#" tooltip="Team">
                    <UsersIcon />
                    <span>Team</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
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
                <SidebarMenuItem>
                  <SidebarMenuButton href="#" tooltip="Settings">
                    <GearIcon />
                    <span>Settings</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <DashboardHeader />
        <main className="flex flex-1 flex-col gap-6 p-6">
          <Tabs defaultValue="members" className="flex-1 gap-4">
            <TabsList>
              <TabsTrigger value="members">
                <UsersIcon data-icon="inline-start" />
                Members
              </TabsTrigger>
              <TabsTrigger value="invites">
                <UserPlusIcon data-icon="inline-start" />
                Invites
              </TabsTrigger>
              <TabsTrigger value="settings">
                <GearIcon data-icon="inline-start" />
                Settings
              </TabsTrigger>
            </TabsList>
            <TabsContent value="members">
              <Card>
                <CardHeader>
                  <CardTitle>Team Members</CardTitle>
                  <CardDescription>
                    Manage access and track activity for your workspace.
                  </CardDescription>
                  <CardAction>
                    <div className="flex items-center gap-2">
                      <FilterPopover
                        search={search}
                        role={role}
                        status={status}
                        onSearchChange={setSearch}
                        onRoleChange={setRole}
                        onStatusChange={setStatus}
                        onReset={resetFilters}
                      />
                      <AddMemberDialog />
                    </div>
                  </CardAction>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <Tabs
                    value={status}
                    onValueChange={(value) => setStatus(String(value))}
                  >
                    <TabsList variant="line">
                      <TabsTrigger value="all">
                        All
                        <Badge variant="secondary">{statusCounts.all}</Badge>
                      </TabsTrigger>
                      <TabsTrigger value="Active">
                        Active
                        <Badge variant="secondary">{statusCounts.Active}</Badge>
                      </TabsTrigger>
                      <TabsTrigger value="Invited">
                        Invited
                        <Badge variant="secondary">{statusCounts.Invited}</Badge>
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                  <TeamMembersTable members={filteredMembers} />
                </CardContent>
                <CardFooter className="flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    Showing {filteredMembers.length} of {teamMembers.length}{" "}
                    members
                  </p>
                  <Pagination className="mx-0 w-auto justify-end">
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          href="#"
                          aria-disabled
                          className="pointer-events-none opacity-50"
                        />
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
            </TabsContent>
            <TabsContent value="invites">
              <Card>
                <CardContent>
                  <Empty>
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <UserPlusIcon />
                      </EmptyMedia>
                      <EmptyTitle>No pending invites</EmptyTitle>
                      <EmptyDescription>
                        Invites you send appear here until the member accepts
                        them.
                      </EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                      <Button variant="outline">
                        <UserPlusIcon data-icon="inline-start" />
                        Invite member
                      </Button>
                    </EmptyContent>
                  </Empty>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="settings">
              <Card>
                <CardHeader>
                  <CardTitle>Workspace settings</CardTitle>
                  <CardDescription>
                    Update the workspace name and the default role for new
                    members.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <FieldGroup>
                    <Field>
                      <FieldLabel htmlFor="workspace-name">
                        Workspace name
                      </FieldLabel>
                      <Input id="workspace-name" defaultValue="Backlit" />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="workspace-default-role">
                        Default role
                      </FieldLabel>
                      <Select defaultValue="Viewer">
                        <SelectTrigger
                          id="workspace-default-role"
                          className="w-full"
                        >
                          <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectItem value="Admin">Admin</SelectItem>
                            <SelectItem value="Editor">Editor</SelectItem>
                            <SelectItem value="Viewer">Viewer</SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                  </FieldGroup>
                </CardContent>
                <CardFooter className="justify-end">
                  <Button variant="primary">Save changes</Button>
                </CardFooter>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

const meta = {
  title: "Layout/Dashboard",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => <DashboardLayout />,
}
