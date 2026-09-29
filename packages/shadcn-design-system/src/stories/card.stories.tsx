import type { Meta, StoryObj } from '@storybook/react-vite'
import { DotsThreeVerticalIcon, InfoIcon, PlusIcon } from './story_icons.tsx'

import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert.tsx'
import { Button } from '../components/ui/button.tsx'
import { Badge } from '../components/ui/badge.tsx'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../components/ui/card.tsx'
import { Field, FieldGroup, FieldLabel } from '../components/ui/field.tsx'
import { Input } from '../components/ui/input.tsx'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '../components/ui/pagination.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.tsx'

const teamMembers = [
  {
    name: 'Jane Cooper',
    email: 'jane.cooper@backlit.com',
    role: 'Admin',
    status: 'Active' as const,
    hours: '32h',
  },
  {
    name: 'John Smith',
    email: 'john.smith@backlit.com',
    role: 'Editor',
    status: 'Active' as const,
    hours: '28h',
  },
  {
    name: 'Esther Howard',
    email: 'esther.howard@backlit.com',
    role: 'Viewer',
    status: 'Invited' as const,
    hours: '—',
  },
  {
    name: 'Robert Fox',
    email: 'robert.fox@backlit.com',
    role: 'Editor',
    status: 'Active' as const,
    hours: '24h',
  },
]

const statusBadgeVariant = {
  Active: 'success',
  Invited: 'warning',
} as const

function MemberStatusBadge({ status }: { status: keyof typeof statusBadgeVariant }) {
  return <Badge variant={statusBadgeVariant[status]}>{status}</Badge>
}

function MembersTable() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Hours</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {teamMembers.map((member) => (
          <TableRow key={member.name}>
            <TableCell>
              <div className="flex flex-col gap-0.5">
                <span className="font-medium">{member.name}</span>
                <span className="text-xs text-muted-foreground">{member.email}</span>
              </div>
            </TableCell>
            <TableCell>{member.role}</TableCell>
            <TableCell>
              <MemberStatusBadge status={member.status} />
            </TableCell>
            <TableCell className="text-right">{member.hours}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/**
 * The table and its pagination in a frame, as the table block renders them.
 * The pagination row is the markup of the table block's pagination.
 */
function MembersTableWithPagination() {
  return (
    <TableFrame>
      <MembersTable />
      <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex min-h-8 items-center text-xs text-muted-foreground tabular-nums">
          1–4 of 24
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
              <PaginationNext href="#" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </TableFrame>
  )
}

function InactiveMembersCallout() {
  return (
    <Alert variant="info">
      <InfoIcon />
      <AlertTitle>Inactive members lose their access</AlertTitle>
      <AlertDescription>
        A member who does not sign in for 30 days loses access to the workspace.
      </AlertDescription>
    </Alert>
  )
}

function InviteMemberForm() {
  return (
    <form>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="invite-name">Name</FieldLabel>
          <Input id="invite-name" placeholder="Jane Cooper" />
        </Field>
        <Field>
          <FieldLabel htmlFor="invite-email">Email</FieldLabel>
          <Input id="invite-email" type="email" placeholder="name@example.com" />
        </Field>
      </FieldGroup>
    </form>
  )
}

function MembersCardHeader() {
  return (
    <CardHeader>
      <CardTitle>Team Members</CardTitle>
      <CardDescription>Manage access and track activity for your workspace.</CardDescription>
      <CardAction>
        <Button size="sm">
          <PlusIcon data-icon="inline-start" />
          Add member
        </Button>
      </CardAction>
    </CardHeader>
  )
}

const meta = {
  title: 'UI/Card',
  component: Card,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['default', 'sm'],
    },
  },
  decorators: [
    (Story) => (
      <div className="w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <div className="w-full max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Project Overview</CardTitle>
          <CardDescription>Track progress and team activity.</CardDescription>
        </CardHeader>
        <CardContent>
          <p>12 open tasks, 4 completed this week, and 2 team members active.</p>
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="outline">Cancel</Button>
          <Button>Continue</Button>
        </CardFooter>
      </Card>
    </div>
  ),
}

export const Small: Story = {
  render: () => (
    <div className="w-full max-w-sm">
      <Card size="sm">
        <CardHeader>
          <CardTitle>Quick Stats</CardTitle>
          <CardDescription>Compact card layout.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm">Revenue is up 12% compared to last month.</p>
        </CardContent>
      </Card>
    </div>
  ),
}

export const WithAction: Story = {
  render: () => (
    <div className="w-full max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
          <CardDescription>You have 3 unread messages.</CardDescription>
          <CardAction>
            <Button variant="ghost" size="icon-sm">
              <DotsThreeVerticalIcon />
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <p>Review updates from your team and project collaborators.</p>
        </CardContent>
      </Card>
    </div>
  ),
}

export const WithForm: Story = {
  render: () => (
    <div className="w-full max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Create Account</CardTitle>
          <CardDescription>Enter your details to get started.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="card-name" className="text-sm font-medium">
                Name
              </label>
              <Input id="card-name" placeholder="Jane Cooper" />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="card-email" className="text-sm font-medium">
                Email
              </label>
              <Input id="card-email" type="email" placeholder="name@example.com" />
            </div>
          </form>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit">Sign up</Button>
        </CardFooter>
      </Card>
    </div>
  ),
}

export const ContentOnly: Story = {
  render: () => (
    <div className="w-full max-w-sm">
      <Card>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            A simple card with content only, useful for stats or short messages.
          </p>
        </CardContent>
      </Card>
    </div>
  ),
}

export const WithImage: Story = {
  render: () => (
    <div className="w-full max-w-lg">
      <Card>
        <img
          src="https://picsum.photos/seed/backlit-workspace/800/450"
          alt="Office workspace"
          className="aspect-video w-full object-cover"
        />
        <CardHeader>
          <CardTitle>Workspace</CardTitle>
          <CardDescription>Modern office environment.</CardDescription>
        </CardHeader>
      </Card>
    </div>
  ),
}

export const WithTable: Story = {
  parameters: {
    layout: 'padded',
  },
  render: () => (
    <div className="w-full max-w-4xl">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Team Members</CardTitle>
          <CardDescription>Manage access and track activity for your workspace.</CardDescription>
          <CardAction>
            <Button size="sm">
              <PlusIcon data-icon="inline-start" />
              Add member
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="">
          <Table bordered striped>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Hours</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teamMembers.map((member) => (
                <TableRow key={member.name}>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{member.name}</span>
                      <span className="text-xs text-muted-foreground">{member.email}</span>
                    </div>
                  </TableCell>
                  <TableCell>{member.role}</TableCell>
                  <TableCell>
                    <MemberStatusBadge status={member.status} />
                  </TableCell>
                  <TableCell className="text-right">{member.hours}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="outline">Cancel</Button>
          <Button variant="secondary">Save draft</Button>
          <Button>Publish</Button>
        </CardFooter>
      </Card>
    </div>
  ),
}

/**
 * No header, and a table is the only content. The content drops its surface,
 * and the tray of the table joins the tray of the card.
 */
export const TableWithoutHeader: Story = {
  parameters: {
    layout: 'padded',
  },
  render: () => (
    <div className="w-full max-w-4xl">
      <Card className="w-full">
        <CardContent>
          <MembersTable />
        </CardContent>
      </Card>
    </div>
  ),
}

/**
 * No header, and a table with its pagination is the only content. The
 * pagination sits on the card tray, under the rows.
 */
export const TableWithPaginationWithoutHeader: Story = {
  parameters: {
    layout: 'padded',
  },
  render: () => (
    <div className="w-full max-w-4xl">
      <Card className="w-full">
        <CardContent>
          <MembersTableWithPagination />
        </CardContent>
      </Card>
    </div>
  ),
}

/**
 * A header, and a table with its pagination is the only content. The content
 * keeps its white surface, the table drops its own tray, and a rule separates
 * the pagination from the rows.
 */
export const TableWithPaginationAndHeader: Story = {
  parameters: {
    layout: 'padded',
  },
  render: () => (
    <div className="w-full max-w-4xl">
      <Card className="w-full">
        <MembersCardHeader />
        <CardContent>
          <MembersTableWithPagination />
        </CardContent>
      </Card>
    </div>
  ),
}

/**
 * No header, and the content holds a callout and a table. The table is not the
 * only content, so no rule applies: the content keeps its surface and its
 * padding, and the table keeps its own tray.
 */
export const TableAndCalloutWithoutHeader: Story = {
  parameters: {
    layout: 'padded',
  },
  render: () => (
    <div className="w-full max-w-4xl">
      <Card className="w-full">
        <CardContent className="flex flex-col gap-4">
          <InactiveMembersCallout />
          <MembersTableWithPagination />
        </CardContent>
      </Card>
    </div>
  ),
}

/**
 * A header, and the content holds a callout and a table. As above, no rule
 * applies.
 */
export const TableAndCalloutWithHeader: Story = {
  parameters: {
    layout: 'padded',
  },
  render: () => (
    <div className="w-full max-w-4xl">
      <Card className="w-full">
        <MembersCardHeader />
        <CardContent className="flex flex-col gap-4">
          <InactiveMembersCallout />
          <MembersTableWithPagination />
        </CardContent>
      </Card>
    </div>
  ),
}

/**
 * No header, and a form is the only content. A form is not a table, so no rule
 * applies: the content keeps its surface and its padding.
 */
export const FormWithoutHeader: Story = {
  render: () => (
    <div className="w-sm">
      <Card>
        <CardContent>
          <InviteMemberForm />
        </CardContent>
        <CardFooter className="justify-end">
          <Button>Send invite</Button>
        </CardFooter>
      </Card>
    </div>
  ),
}

/**
 * A header, and a form is the only content. As above, no rule applies.
 */
export const FormWithHeader: Story = {
  render: () => (
    <div className="w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Invite a member</CardTitle>
          <CardDescription>The member gets an email with a link to join.</CardDescription>
        </CardHeader>
        <CardContent>
          <InviteMemberForm />
        </CardContent>
        <CardFooter className="justify-end">
          <Button>Send invite</Button>
        </CardFooter>
      </Card>
    </div>
  ),
}

/**
 * A header, and the content holds a callout and a form. As above, no rule
 * applies.
 */
export const FormAndCalloutWithHeader: Story = {
  render: () => (
    <div className="w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Invite a member</CardTitle>
          <CardDescription>The member gets an email with a link to join.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <InactiveMembersCallout />
          <InviteMemberForm />
        </CardContent>
        <CardFooter className="justify-end">
          <Button>Send invite</Button>
        </CardFooter>
      </Card>
    </div>
  ),
}
