import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { Button } from '../components/ui/button.tsx'
import { PendingRegion } from '../components/ui/pending_region.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.tsx'

const meta = {
  title: 'UI/PendingRegion',
  component: PendingRegion,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof PendingRegion>

export default meta
type Story = StoryObj<typeof meta>

const subscribers = [
  { email: 'jane.cooper@example.com', status: 'Active' },
  { email: 'john.smith@example.com', status: 'Pending' },
  { email: 'esther.howard@example.com', status: 'Unsubscribed' },
]

function SubscribersTable() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Email</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {subscribers.map((subscriber) => (
          <TableRow key={subscriber.email}>
            <TableCell>{subscriber.email}</TableCell>
            <TableCell>{subscriber.status}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export const Default: Story = {
  args: { pending: false },
  render: (args) => (
    <PendingRegion {...args} className="w-96">
      <SubscribersTable />
    </PendingRegion>
  ),
}

export const Pending: Story = {
  args: { pending: true },
  render: (args) => (
    <PendingRegion {...args} className="w-96">
      <SubscribersTable />
    </PendingRegion>
  ),
}

/**
 * Only the rows are stale. The region renders as the table body, because a
 * `div` is not permitted inside a table, and the header stays sharp.
 */
export const TableBodyOnly: Story = {
  args: { pending: true },
  render: (args) => (
    <div className="w-96">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <PendingRegion {...args} render={<TableBody />}>
          {subscribers.map((subscriber) => (
            <TableRow key={subscriber.email}>
              <TableCell>{subscriber.email}</TableCell>
              <TableCell>{subscriber.status}</TableCell>
            </TableRow>
          ))}
        </PendingRegion>
      </Table>
    </div>
  ),
}

/** The control stays outside the region, so it stays sharp and usable. */
export const WithControl: Story = {
  args: { pending: false },
  render: function Render() {
    const [pending, setPending] = useState(false)

    return (
      <div className="flex w-96 flex-col gap-4">
        <Button variant="outline" onClick={() => setPending((current) => !current)}>
          {pending ? 'Finish the request' : 'Start a request'}
        </Button>
        <PendingRegion pending={pending}>
          <SubscribersTable />
        </PendingRegion>
      </div>
    )
  },
}
