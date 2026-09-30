import type { Meta, StoryObj } from '@storybook/react-vite'

import { Avatar, AvatarFallback } from '../components/ui/avatar.tsx'
import { Badge } from '../components/ui/badge.tsx'
import { Button } from '../components/ui/button.tsx'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '../components/ui/pagination.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableCellDescription,
  TableCellEmpty,
  TableCellMedia,
  TableCellTitle,
  TableFooter,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.tsx'

const invoices = [
  {
    invoice: 'INV001',
    status: 'Paid',
    method: 'Credit Card',
    amount: '$250.00',
  },
  {
    invoice: 'INV002',
    status: 'Pending',
    method: 'PayPal',
    amount: '$150.00',
  },
  {
    invoice: 'INV003',
    status: 'Unpaid',
    method: 'Bank Transfer',
    amount: '$350.00',
  },
  {
    invoice: 'INV004',
    status: 'Paid',
    method: 'Credit Card',
    amount: '$450.00',
  },
  {
    invoice: 'INV005',
    status: 'Paid',
    method: 'PayPal',
    amount: '$550.00',
  },
]

function InvoiceTable({
  bordered = false,
  striped = false,
}: {
  bordered?: boolean
  striped?: boolean
}) {
  return (
    <Table bordered={bordered} striped={striped}>
      <TableHeader>
        <TableRow>
          <TableHead className="w-28">Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.invoice}>
            <TableCell className="font-medium">{invoice.invoice}</TableCell>
            <TableCell>{invoice.status}</TableCell>
            <TableCell>{invoice.method}</TableCell>
            <TableCell className="text-right">{invoice.amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>Total</TableCell>
          <TableCell className="text-right">$1,750.00</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  )
}

const meta = {
  title: 'UI/Table',
  component: Table,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    bordered: {
      control: 'boolean',
      description: 'Adds vertical borders between columns.',
    },
    striped: {
      control: 'boolean',
      description: 'Applies alternate background styling to table rows.',
    },
  },
} satisfies Meta<typeof Table>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => <InvoiceTable />,
}

/**
 * A cell with two lines: a `TableCellTitle` that opens the record, and a
 * `TableCellDescription` under it. The first row has no description.
 */
export const TwoLineCells: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Customer</TableHead>
          <TableHead>Plan</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>
            <TableCellTitle render={<a href="#" />}>Kestrel Labs</TableCellTitle>
          </TableCell>
          <TableCell>Growth</TableCell>
          <TableCell className="text-right">£640.00</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>
            <TableCellTitle render={<a href="#" />}>Northwind Traders</TableCellTitle>
            <TableCellDescription>northwind-traders.example.com</TableCellDescription>
          </TableCell>
          <TableCell>
            <TableCellTitle>Enterprise</TableCellTitle>
            <TableCellDescription>Renews 28 Feb 2027</TableCellDescription>
          </TableCell>
          <TableCell className="text-right">$18,400.00</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}

/** Cells with no value: a `TableCellEmpty` holds "—" or a word the author chooses. */
export const EmptyCells: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Ticket</TableHead>
          <TableHead>Priority</TableHead>
          <TableHead>Assignee</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Payment failed for invoice #KL-00331</TableCell>
          <TableCell>
            <TableCellEmpty>—</TableCellEmpty>
          </TableCell>
          <TableCell>
            <TableCellEmpty>Unassigned</TableCellEmpty>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Cannot log in after password reset</TableCell>
          <TableCell>Normal</TableCell>
          <TableCell>Tomás Echeverría</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}

/**
 * A cell with a visual before its lines, in a `TableCellMedia`: an avatar
 * beside a name and an organization, and an avatar beside a name only.
 */
export const MediaCells: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Requester</TableHead>
          <TableHead>Assignee</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>
            <TableCellMedia>
              <Avatar size="sm">
                <AvatarFallback>RO</AvatarFallback>
              </Avatar>
              <TableCellTitle>Rachel Okonkwo</TableCellTitle>
              <TableCellDescription>Northwind Traders</TableCellDescription>
            </TableCellMedia>
          </TableCell>
          <TableCell>
            <TableCellMedia>
              <Avatar size="sm">
                <AvatarFallback>PR</AvatarFallback>
              </Avatar>
              <TableCellTitle>Priya Raghunathan</TableCellTitle>
            </TableCellMedia>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>
            <TableCellMedia>
              <Avatar size="sm">
                <AvatarFallback>佐</AvatarFallback>
              </Avatar>
              <TableCellTitle>佐藤 健太</TableCellTitle>
              <TableCellDescription>株式会社ミナト精機</TableCellDescription>
            </TableCellMedia>
          </TableCell>
          <TableCell>
            <TableCellMedia>
              <Avatar size="sm">
                <AvatarFallback>JB</AvatarFallback>
              </Avatar>
              <TableCellTitle>Jonas Berg</TableCellTitle>
            </TableCellMedia>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}

/**
 * A table with its pagination under it, and no card around either. This is the
 * row a paginated table draws: the range on the left, the controls on the
 * right, and a rule between the table and the row, which is what separates the
 * records from the control of the page.
 *
 * A control that leads nowhere — Previous on the first page — is marked with
 * aria-disabled and takes no presses.
 */
export const WithPagination: Story = {
  render: () => (
    <div className="flex flex-col">
      <InvoiceTable />
      <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex min-h-8 items-center text-xs text-muted-foreground tabular-nums">
          1–5 of 42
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
              <PaginationEllipsis />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#">9</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="#" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  ),
}

/**
 * The table and its pagination in a table frame, as the table block renders
 * them. The frame draws one tray under both, so the pagination sits on the
 * tray under the rows. The pagination row is the same markup as above; the
 * frame removes its top rule and gives it the side padding of the tray.
 */
export const InTableFrame: Story = {
  render: () => (
    <TableFrame>
      <InvoiceTable />
      <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex min-h-8 items-center text-xs text-muted-foreground tabular-nums">
          1–5 of 42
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
              <PaginationEllipsis />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#">9</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="#" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </TableFrame>
  ),
}

/**
 * The same row with Previous and Next alone, for a table that knows the page it
 * is on but not how many pages there are. Without a total there is no numbered
 * page to link to, and the range reads the page instead.
 */
export const WithPreviousAndNext: Story = {
  render: () => (
    <div className="flex flex-col">
      <InvoiceTable />
      <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex min-h-8 items-center text-xs text-muted-foreground tabular-nums">
          Page 3
        </p>
        <Pagination className="mx-0 w-auto justify-end">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious href="#" />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="#" aria-disabled className="pointer-events-none opacity-50" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  ),
}

/**
 * Sort icons only. Invoice is ascending, Amount is descending, and the other
 * columns are unsorted.
 */
export const SortIcons: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-28" sortable sortDirection="asc">
            Invoice
          </TableHead>
          <TableHead sortable>Status</TableHead>
          <TableHead sortable>Method</TableHead>
          <TableHead className="text-right" sortable sortDirection="desc">
            Amount
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.invoice}>
            <TableCell className="font-medium">{invoice.invoice}</TableCell>
            <TableCell>{invoice.status}</TableCell>
            <TableCell>{invoice.method}</TableCell>
            <TableCell className="text-right">{invoice.amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
}

export const BorderedColumns: Story = {
  render: () => <InvoiceTable bordered />,
}

export const StripedRows: Story = {
  render: () => <InvoiceTable striped />,
}

export const BorderedAndStriped: Story = {
  render: () => <InvoiceTable bordered striped />,
}

export const StripedWithSelection: Story = {
  render: () => (
    <Table striped>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell className="font-medium">INV001</TableCell>
          <TableCell>Paid</TableCell>
          <TableCell className="text-right">$250.00</TableCell>
        </TableRow>
        <TableRow data-state="selected">
          <TableCell className="font-medium">INV002</TableCell>
          <TableCell>Pending</TableCell>
          <TableCell className="text-right">$150.00</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">INV003</TableCell>
          <TableCell>Unpaid</TableCell>
          <TableCell className="text-right">$350.00</TableCell>
        </TableRow>
        <TableRow data-state="selected">
          <TableCell className="font-medium">INV004</TableCell>
          <TableCell>Paid</TableCell>
          <TableCell className="text-right">$450.00</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}

export const WithActions: Story = {
  render: () => (
    <Table bordered>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell className="font-medium">Jane Cooper</TableCell>
          <TableCell>jane@example.com</TableCell>
          <TableCell className="text-right">
            <Button variant="outline" size="xs">
              Edit
            </Button>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">John Smith</TableCell>
          <TableCell>john@example.com</TableCell>
          <TableCell className="text-right">
            <Button variant="outline" size="sm">
              Edit
            </Button>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}

export const SelectedRow: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell className="font-medium">INV001</TableCell>
          <TableCell>Paid</TableCell>
          <TableCell className="text-right">$250.00</TableCell>
        </TableRow>
        <TableRow data-state="selected">
          <TableCell className="font-medium">INV002</TableCell>
          <TableCell>Pending</TableCell>
          <TableCell className="text-right">$150.00</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">INV003</TableCell>
          <TableCell>Unpaid</TableCell>
          <TableCell className="text-right">$350.00</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}

const wideRows = [
  {
    id: 'USR-001',
    name: 'Jane Cooper',
    email: 'jane@example.com',
    department: 'Engineering',
    role: 'Senior Developer',
    location: 'San Francisco',
    status: 'Active' as const,
  },
  {
    id: 'USR-002',
    name: 'John Smith',
    email: 'john@example.com',
    department: 'Design',
    role: 'Product Designer',
    location: 'New York',
    status: 'Active' as const,
  },
  {
    id: 'USR-003',
    name: 'Esther Howard',
    email: 'esther@example.com',
    department: 'Marketing',
    role: 'Campaign Manager',
    location: 'Chicago',
    status: 'Inactive' as const,
  },
  {
    id: 'USR-004',
    name: 'Robert Fox',
    email: 'robert@example.com',
    department: 'Sales',
    role: 'Account Executive',
    location: 'Austin',
    status: 'Active' as const,
  },
]

const statusBadgeVariant = {
  Active: 'success',
  Inactive: 'destructive',
} as const

function StatusBadge({ status }: { status: keyof typeof statusBadgeVariant }) {
  return <Badge variant={statusBadgeVariant[status]}>{status}</Badge>
}

export const StickyColumns: Story = {
  render: () => (
    <div className="max-w-4xl">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead sticky className="min-w-28">
              ID
            </TableHead>
            <TableHead className="min-w-40">Name</TableHead>
            <TableHead className="min-w-48">Email</TableHead>
            <TableHead className="min-w-36">Department</TableHead>
            <TableHead className="min-w-40">Role</TableHead>
            <TableHead className="min-w-36">Location</TableHead>
            <TableHead sticky="right" className="min-w-28 text-right">
              Status
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {wideRows.map((row) => (
            <TableRow key={row.id}>
              <TableCell sticky className="font-medium">
                {row.id}
              </TableCell>
              <TableCell>{row.name}</TableCell>
              <TableCell>{row.email}</TableCell>
              <TableCell>{row.department}</TableCell>
              <TableCell>{row.role}</TableCell>
              <TableCell>{row.location}</TableCell>
              <TableCell sticky="right" className="text-right">
                <StatusBadge status={row.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  ),
}
