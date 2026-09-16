import type { Meta, StoryObj } from '@storybook/react-vite'
import { CalendarBlankIcon, GearIcon } from '@phosphor-icons/react'

import { Button } from '../components/ui/button.tsx'
import { Input } from '../components/ui/input.tsx'
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '../components/ui/popover.tsx'

const meta = {
  title: 'UI/Popover',
  component: Popover,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Popover>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>Open Popover</PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Dimensions</PopoverTitle>
          <PopoverDescription>Set the width and height for the layer.</PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  ),
}

/**
 * `PopoverClose` closes the popover it sits in. It draws a button, so give it
 * a `render` when the thing that closes the popover is not one.
 */
export const WithClose: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>Filter</PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Status</PopoverTitle>
          <PopoverDescription>The filter applies at once.</PopoverDescription>
        </PopoverHeader>
        <div className="flex justify-end">
          <PopoverClose render={<Button size="sm" />}>Done</PopoverClose>
        </div>
      </PopoverContent>
    </Popover>
  ),
}

export const WithForm: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        <GearIcon data-icon="inline-start" />
        Settings
      </PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Layer Settings</PopoverTitle>
          <PopoverDescription>Adjust the dimensions for this layer.</PopoverDescription>
        </PopoverHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="popover-width" className="text-sm font-medium">
              Width
            </label>
            <Input id="popover-width" defaultValue="100%" />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="popover-height" className="text-sm font-medium">
              Height
            </label>
            <Input id="popover-height" defaultValue="25px" />
          </div>
          <Button size="sm">Apply</Button>
        </div>
      </PopoverContent>
    </Popover>
  ),
}

export const WithActions: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" size="icon" />}>
        <CalendarBlankIcon />
      </PopoverTrigger>
      <PopoverContent className="w-64">
        <PopoverHeader>
          <PopoverTitle>Schedule</PopoverTitle>
          <PopoverDescription>Pick a date for the event.</PopoverDescription>
        </PopoverHeader>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm">
            Cancel
          </Button>
          <Button size="sm">Confirm</Button>
        </div>
      </PopoverContent>
    </Popover>
  ),
}

export const Positions: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-4 p-16">
      <div />
      <Popover>
        <PopoverTrigger render={<Button variant="outline" size="sm" />}>Top</PopoverTrigger>
        <PopoverContent side="top">
          <PopoverHeader>
            <PopoverTitle>Top</PopoverTitle>
            <PopoverDescription>Popover on top.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
      <div />
      <Popover>
        <PopoverTrigger render={<Button variant="outline" size="sm" />}>Left</PopoverTrigger>
        <PopoverContent side="left">
          <PopoverHeader>
            <PopoverTitle>Left</PopoverTitle>
            <PopoverDescription>Popover on left.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
      <div />
      <Popover>
        <PopoverTrigger render={<Button variant="outline" size="sm" />}>Right</PopoverTrigger>
        <PopoverContent side="right">
          <PopoverHeader>
            <PopoverTitle>Right</PopoverTitle>
            <PopoverDescription>Popover on right.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
      <div />
      <Popover>
        <PopoverTrigger render={<Button variant="outline" size="sm" />}>Bottom</PopoverTrigger>
        <PopoverContent side="bottom">
          <PopoverHeader>
            <PopoverTitle>Bottom</PopoverTitle>
            <PopoverDescription>Popover on bottom.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
      <div />
    </div>
  ),
}

export const Alignment: Story = {
  render: () => (
    <div className="flex gap-4">
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>Start</PopoverTrigger>
        <PopoverContent align="start">
          <PopoverHeader>
            <PopoverTitle>Start</PopoverTitle>
            <PopoverDescription>Aligned to start.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>Center</PopoverTrigger>
        <PopoverContent align="center">
          <PopoverHeader>
            <PopoverTitle>Center</PopoverTitle>
            <PopoverDescription>Aligned to center.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>End</PopoverTrigger>
        <PopoverContent align="end">
          <PopoverHeader>
            <PopoverTitle>End</PopoverTitle>
            <PopoverDescription>Aligned to end.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
    </div>
  ),
}
