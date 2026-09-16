import type { Meta, StoryObj } from '@storybook/react-vite'

import { Badge } from '../components/ui/badge.tsx'
import { Button } from '../components/ui/button.tsx'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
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
      <TableCaption>A list of recent invoices.</TableCaption>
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

export const SortIcons: Story = {
  render: () => (
    <Table>
      <TableCaption>
        Sort icons only. Invoice is ascending, Amount is descending, and the other columns are
        unsorted.
      </TableCaption>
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
