import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { Button } from '../components/ui/button.tsx'
import { toast, Toaster } from '../components/ui/toast.tsx'

const meta = {
  title: 'UI/Toast',
  component: Toaster,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Toaster>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Toaster>
      <Button
        onClick={() => {
          toast.add({
            title: 'Record saved',
            description: 'The changes are live.',
          })
        }}
      >
        Raise a toast
      </Button>
    </Toaster>
  ),
}

/**
 * The type puts a mark at the start of the notice. The surface stays neutral,
 * and only the error mark takes a colour. These are the same words that the
 * manager writes for a promise, so a promise toast gets the correct mark.
 */
export const Types: Story = {
  render: () => (
    <Toaster>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => {
            toast.add({ title: 'Record saved', type: 'success' })
          }}
        >
          Success
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            toast.add({ title: 'Two records were merged', type: 'info' })
          }}
        >
          Info
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            toast.add({ title: 'The licence expires in 3 days', type: 'warning' })
          }}
        >
          Warning
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            toast.add({ title: 'The record did not save', type: 'error' })
          }}
        >
          Error
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            toast.add({ title: 'Importing the records', type: 'loading', timeout: 0 })
          }}
        >
          Loading
        </Button>
      </div>
    </Toaster>
  ),
}

export const WithDescription: Story = {
  render: () => (
    <Toaster>
      <Button
        onClick={() => {
          toast.add({
            title: 'The import finished',
            description: '1,284 records were added and 12 were skipped.',
            type: 'success',
          })
        }}
      >
        Raise a toast
      </Button>
    </Toaster>
  ),
}

/**
 * The action comes from `actionProps`. The primitive draws no button when a
 * toast carries no action, so the list can always hold the part.
 */
export const WithAction: Story = {
  render: () => (
    <Toaster>
      <Button
        onClick={() => {
          toast.add({
            title: 'The record was deleted',
            actionProps: {
              children: 'Undo',
              onClick: fn(),
            },
          })
        }}
      >
        Delete the record
      </Button>
    </Toaster>
  ),
}

/**
 * `promise` moves one toast through its three states. It writes the type, so
 * the mark changes from the spinner to the tick or the cross.
 */
export const Promise: Story = {
  render: () => (
    <Toaster>
      <Button
        onClick={() => {
          void toast.promise(
            new window.Promise((resolve) => {
              window.setTimeout(resolve, 2000)
            }),
            {
              loading: 'Sending the newsletter',
              success: 'The newsletter went to 4,120 subscribers',
              error: 'The newsletter did not send',
            }
          )
        }}
      >
        Send the newsletter
      </Button>
    </Toaster>
  ),
}

/**
 * The toasts stack, newest at the front. Point at the stack, or press F6, to
 * open it out. Drag a toast down or to the right to dismiss it.
 */
export const Stacked: Story = {
  render: () => (
    <Toaster>
      <Button
        onClick={() => {
          toast.add({ title: 'The first record saved', type: 'success' })
          toast.add({ title: 'The second record saved', type: 'success' })
          toast.add({ title: 'The third record did not save', type: 'error' })
        }}
      >
        Raise three toasts
      </Button>
    </Toaster>
  ),
}
