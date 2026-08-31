import type { Meta, StoryObj } from "@storybook/react-vite"
import { InfoIcon, PlusIcon } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const meta = {
  title: "UI/Tooltip",
  component: Tooltip,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Tooltip>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" />}>
        Hover me
      </TooltipTrigger>
      <TooltipContent>Add to library</TooltipContent>
    </Tooltip>
  ),
}

export const IconButton: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" size="icon" />}>
        <PlusIcon />
      </TooltipTrigger>
      <TooltipContent>Create project</TooltipContent>
    </Tooltip>
  ),
}

export const WithShortcut: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" />}>
        Save
      </TooltipTrigger>
      <TooltipContent>
        Save changes
        <kbd data-slot="kbd" className="rounded border px-1 font-mono text-[10px]">
          ⌘S
        </kbd>
      </TooltipContent>
    </Tooltip>
  ),
}

export const LongContent: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger render={<Button variant="ghost" size="icon" />}>
        <InfoIcon />
      </TooltipTrigger>
      <TooltipContent>
        Tooltips provide brief, contextual information when users hover or focus
        on an element.
      </TooltipContent>
    </Tooltip>
  ),
}

export const Positions: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-4 p-16">
      <div />
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" />}>Top</TooltipTrigger>
        <TooltipContent side="top">Tooltip on top</TooltipContent>
      </Tooltip>
      <div />
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" />}>Left</TooltipTrigger>
        <TooltipContent side="left">Tooltip on left</TooltipContent>
      </Tooltip>
      <div />
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" />}>Right</TooltipTrigger>
        <TooltipContent side="right">Tooltip on right</TooltipContent>
      </Tooltip>
      <div />
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" />}>Bottom</TooltipTrigger>
        <TooltipContent side="bottom">Tooltip on bottom</TooltipContent>
      </Tooltip>
      <div />
    </div>
  ),
}

export const Alignment: Story = {
  render: () => (
    <div className="flex gap-4">
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" />}>Start</TooltipTrigger>
        <TooltipContent align="start">Aligned to start</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" />}>Center</TooltipTrigger>
        <TooltipContent align="center">Aligned to center</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" />}>End</TooltipTrigger>
        <TooltipContent align="end">Aligned to end</TooltipContent>
      </Tooltip>
    </div>
  ),
}
