import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  CopyIcon,
  CurrencyDollarIcon,
  EyeIcon,
  EyeSlashIcon,
  MagnifyingGlassIcon,
} from "@phosphor-icons/react"
import { useState } from "react"
import { fn } from "storybook/test"

import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"

const meta = {
  title: "UI/Input",
  component: Input,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    type: {
      control: "select",
      options: ["text", "email", "password", "search", "tel", "url", "number", "file"],
    },
    disabled: {
      control: "boolean",
    },
    placeholder: {
      control: "text",
    },
  },
  args: {
    placeholder: "Enter text...",
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithValue: Story = {
  args: {
    defaultValue: "Hello world",
  },
}

export const Disabled: Story = {
  args: {
    disabled: true,
    defaultValue: "Disabled input",
  },
}

export const Invalid: Story = {
  args: {
    "aria-invalid": true,
    defaultValue: "Invalid value",
  },
}

export const Email: Story = {
  args: {
    type: "email",
    placeholder: "name@example.com",
  },
}

export const Password: Story = {
  args: {
    type: "password",
    placeholder: "Enter your password",
  },
}

export const Search: Story = {
  args: {
    type: "search",
    placeholder: "Search...",
  },
}

export const WithLabel: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <label htmlFor="email" className="text-sm font-medium">
        Email
      </label>
      <Input id="email" type="email" placeholder="name@example.com" />
    </div>
  ),
}

export const File: Story = {
  args: {
    type: "file",
  },
}

export const AllTypes: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-3">
      <Input type="text" placeholder="Text" />
      <Input type="email" placeholder="Email" />
      <Input type="password" placeholder="Password" />
      <Input type="search" placeholder="Search" />
      <Input type="number" placeholder="Number" />
    </div>
  ),
}

export const WithPrefix: Story = {
  render: () => (
    <InputGroup>
      <InputGroupAddon align="inline-start">
        <InputGroupText>
          <MagnifyingGlassIcon />
        </InputGroupText>
      </InputGroupAddon>
      <InputGroupInput placeholder="Search members..." />
    </InputGroup>
  ),
}

export const WithSuffix: Story = {
  render: () => (
    <InputGroup>
      <InputGroupInput placeholder="workspace" />
      <InputGroupAddon align="inline-end">
        <InputGroupText>.backlit.com</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  ),
}

export const WithPrefixAndSuffix: Story = {
  render: () => (
    <InputGroup>
      <InputGroupAddon align="inline-start">
        <InputGroupText>
          <CurrencyDollarIcon />
        </InputGroupText>
      </InputGroupAddon>
      <InputGroupInput type="number" placeholder="0.00" />
      <InputGroupAddon align="inline-end">
        <InputGroupText>USD</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  ),
}

export const WithButtonGroupSuffix: Story = {
  render: () => (
    <InputGroup>
      <InputGroupInput defaultValue="backlit-dashboard" />
      <InputGroupAddon align="inline-end">
        <InputGroupButton aria-label="Copy link">
          <CopyIcon />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  ),
}

export const PasswordWithButtonGroup: Story = {
  render: function Render() {
    const [visible, setVisible] = useState(false)

    return (
      <InputGroup>
        <InputGroupInput
          type={visible ? "text" : "password"}
          placeholder="Enter your password"
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? <EyeSlashIcon /> : <EyeIcon />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    )
  },
}
