import type { Meta, StoryObj } from "@storybook/react-vite"
import { fn } from "storybook/test"

import { Textarea } from "@/components/ui/textarea"

const meta = {
  title: "UI/Textarea",
  component: Textarea,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    disabled: {
      control: "boolean",
    },
    placeholder: {
      control: "text",
    },
    rows: {
      control: "number",
    },
  },
  args: {
    placeholder: "Enter a description...",
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Textarea>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithValue: Story = {
  args: {
    defaultValue:
      "This is a longer piece of text that demonstrates how the textarea handles multiple lines of content.",
  },
}

export const Disabled: Story = {
  args: {
    disabled: true,
    defaultValue: "This textarea is disabled.",
  },
}

export const Invalid: Story = {
  args: {
    "aria-invalid": true,
    defaultValue: "This field has a validation error.",
  },
}

export const WithLabel: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <label htmlFor="description" className="text-sm font-medium">
        Description
      </label>
      <Textarea
        id="description"
        placeholder="Describe your project..."
        rows={4}
      />
    </div>
  ),
}

export const FixedRows: Story = {
  args: {
    rows: 6,
    placeholder: "Fixed height with 6 rows",
  },
}

export const InContext: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="notes" className="text-sm font-medium">
          Notes
        </label>
        <Textarea
          id="notes"
          placeholder="Add any additional notes..."
          rows={3}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="feedback" className="text-sm font-medium">
          Feedback
        </label>
        <Textarea
          id="feedback"
          defaultValue="Great work on the latest release!"
          rows={3}
        />
      </div>
    </div>
  ),
}
