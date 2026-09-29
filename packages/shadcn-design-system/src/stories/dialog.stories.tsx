import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { Button } from '../components/ui/button.tsx'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog.tsx'
import { Field, FieldDescription, FieldLabel } from '../components/ui/field.tsx'
import { Input } from '../components/ui/input.tsx'

const meta = {
  title: 'UI/Dialog',
  component: Dialog,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Dialog>

export default meta
type Story = StoryObj<typeof meta>

/**
 * A form in a dialog. The panel holds the header and the fields, and the
 * buttons sit on the tray under it.
 */
export const Default: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Edit settings</DialogTrigger>
      <DialogContent>
        <DialogPanel>
          <DialogHeader>
            <DialogTitle>Edit queue settings</DialogTitle>
            <DialogDescription>webhooks.stripe.deliver</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel>Concurrency</FieldLabel>
              <Input type="number" defaultValue={8} />
            </Field>
            <Field>
              <FieldLabel>Attempts</FieldLabel>
              <Input type="number" defaultValue={5} />
            </Field>
          </div>
          <Field>
            <FieldLabel>Rate limit</FieldLabel>
            <Input defaultValue="120 jobs per minute" />
            <FieldDescription>Leave empty for no limit.</FieldDescription>
          </Field>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
          <Button type="submit">Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

export const WithoutCloseButton: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Open dialog</DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogPanel>
          <DialogHeader>
            <DialogTitle>Worker disconnected</DialogTitle>
            <DialogDescription>
              worker-eu-1 stopped sending heartbeats at 14:29. Its 3 active jobs go back to the
              queue after the lock expires.
            </DialogDescription>
          </DialogHeader>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Close</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

export const WithFooterCloseButton: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Share link</DialogTrigger>
      <DialogContent>
        <DialogPanel>
          <DialogHeader>
            <DialogTitle>Share job</DialogTitle>
            <DialogDescription>
              Anyone in the workspace with this link can view the job.
            </DialogDescription>
          </DialogHeader>
          <Input
            readOnly
            aria-label="Link"
            defaultValue="https://backlit.dev/queues/webhooks.stripe.deliver/jobs/38119871"
          />
        </DialogPanel>
        <DialogFooter showCloseButton>
          <Button>Copy link</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

/** A long form. The panel scrolls, and the footer stays in view. */
export const LongContent: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Edit schedule</DialogTrigger>
      <DialogContent>
        <DialogPanel>
          <DialogHeader>
            <DialogTitle>Edit job scheduler</DialogTitle>
            <DialogDescription>nightly-invoice-run on billing:invoice-generate</DialogDescription>
          </DialogHeader>
          {[
            ['Name', 'nightly-invoice-run'],
            ['Cron pattern', '0 2 * * *'],
            ['Time zone', 'Europe/Berlin'],
            ['Start date', '2026-01-01'],
            ['End date', ''],
            ['Limit', ''],
            ['Job name', 'generate-invoices'],
            ['Priority', '5'],
            ['Attempts', '3'],
            ['Backoff', 'exponential, 30 s'],
          ].map(([label = '', value = '']) => (
            <Field key={label}>
              <FieldLabel>{label}</FieldLabel>
              <Input defaultValue={value} />
            </Field>
          ))}
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
          <Button type="submit">Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

function DeleteQueueDialog() {
  const queue = 'webhooks.stripe.deliver'
  const [typed, setTyped] = React.useState('')

  return (
    <Dialog onOpenChange={(open) => (open ? null : setTyped(''))}>
      <DialogTrigger render={<Button variant="destructive-outline" />}>Delete queue</DialogTrigger>
      <DialogContent>
        <DialogPanel>
          <DialogHeader>
            <DialogTitle>Delete queue?</DialogTitle>
            <DialogDescription>
              The queue, its 1,284 waiting jobs and 38 failed jobs, and 2 job schedulers are
              removed. You cannot undo this.
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel>
              Type <span className="font-mono">{queue}</span> to confirm
            </FieldLabel>
            <Input
              autoComplete="off"
              spellCheck={false}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
          </Field>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
          <Button variant="destructive" disabled={typed !== queue}>
            Delete queue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * A confirmation that asks for the name of the thing to delete. The delete
 * button stays disabled until the typed text matches, and the text clears
 * when the dialog closes.
 */
export const TypeToConfirm: Story = {
  render: () => <DeleteQueueDialog />,
}
