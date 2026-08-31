import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { fn } from "storybook/test"
import {
  ChartBarIcon,
  ChartLineIcon,
  ChartPieIcon,
} from "@phosphor-icons/react"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const teamMembers = [
  { id: "jane", name: "Jane Cooper", email: "jane.cooper@backlit.com" },
  { id: "john", name: "John Smith", email: "john.smith@backlit.com" },
  { id: "esther", name: "Esther Howard", email: "esther.howard@backlit.com" },
  { id: "robert", name: "Robert Fox", email: "robert.fox@backlit.com" },
  { id: "cameron", name: "Cameron Williamson", email: "cameron.w@backlit.com" },
  { id: "courtney", name: "Courtney Henry", email: "courtney.h@backlit.com" },
  { id: "darlene", name: "Darlene Robertson", email: "darlene.r@backlit.com" },
  { id: "ralph", name: "Ralph Edwards", email: "ralph.edwards@backlit.com" },
  { id: "bessie", name: "Bessie Cooper", email: "bessie.cooper@backlit.com" },
  { id: "jerome", name: "Jerome Bell", email: "jerome.bell@backlit.com" },
  { id: "kathryn", name: "Kathryn Murphy", email: "kathryn.m@backlit.com" },
  { id: "marvin", name: "Marvin McKinney", email: "marvin.m@backlit.com" },
  { id: "arlene", name: "Arlene McCoy", email: "arlene.mccoy@backlit.com" },
  { id: "albert", name: "Albert Flores", email: "albert.flores@backlit.com" },
  { id: "devon", name: "Devon Lane", email: "devon.lane@backlit.com" },
  { id: "eleanor", name: "Eleanor Pena", email: "eleanor.pena@backlit.com" },
  { id: "floyd", name: "Floyd Miles", email: "floyd.miles@backlit.com" },
  { id: "guy", name: "Guy Hawkins", email: "guy.hawkins@backlit.com" },
  { id: "jacob", name: "Jacob Jones", email: "jacob.jones@backlit.com" },
  { id: "kristin", name: "Kristin Watson", email: "kristin.w@backlit.com" },
]

function MemberOption({ name, email }: { name: string; email: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-medium">{name}</span>
      <span className="text-xs text-muted-foreground">{email}</span>
    </div>
  )
}

const meta = {
  title: "UI/Select",
  component: Select,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  args: {
    onValueChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-56">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Select>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => (
    <Select defaultValue="apple" {...args}>
      <SelectTrigger>
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
        <SelectItem value="orange">Orange</SelectItem>
        <SelectItem value="grape">Grape</SelectItem>
      </SelectContent>
    </Select>
  ),
}

export const Placeholder: Story = {
  render: (args) => (
    <Select {...args}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
        <SelectItem value="orange">Orange</SelectItem>
      </SelectContent>
    </Select>
  ),
}

export const Controlled: Story = {
  render: (args) => {
    const [value, setValue] = useState("editor")
    const { onValueChange } = args

    return (
      <div className="flex flex-col gap-2">
        <Select
          value={value}
          onValueChange={(nextValue, eventDetails) => {
            setValue(nextValue as string)
            onValueChange?.(nextValue, eventDetails)
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectItem value="editor">Editor</SelectItem>
            <SelectItem value="viewer">Viewer</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">
          Selected: {value ?? "none"}
        </p>
      </div>
    )
  },
}

export const Small: Story = {
  render: (args) => (
    <Select defaultValue="editor" {...args}>
      <SelectTrigger size="sm">
        <SelectValue placeholder="Role" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="admin">Admin</SelectItem>
        <SelectItem value="editor">Editor</SelectItem>
        <SelectItem value="viewer">Viewer</SelectItem>
      </SelectContent>
    </Select>
  ),
}

export const WithIcons: Story = {
  render: (args) => (
    <Select defaultValue="line" {...args}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Chart type" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="line">
          <ChartLineIcon />
          Line
        </SelectItem>
        <SelectItem value="bar">
          <ChartBarIcon />
          Bar
        </SelectItem>
        <SelectItem value="pie">
          <ChartPieIcon />
          Pie
        </SelectItem>
      </SelectContent>
    </Select>
  ),
}

export const DisabledItems: Story = {
  render: (args) => (
    <Select defaultValue="apple" {...args}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
        <SelectItem value="grape" disabled>
          Grapes
        </SelectItem>
        <SelectItem value="pineapple">Pineapple</SelectItem>
      </SelectContent>
    </Select>
  ),
}

export const Multiple: Story = {
  render: (args) => {
    const fruits = [
      { value: "apple", label: "Apple" },
      { value: "banana", label: "Banana" },
      { value: "blueberry", label: "Blueberry" },
      { value: "grape", label: "Grape" },
      { value: "pineapple", label: "Pineapple" },
    ]

    return (
      <Select
        multiple
        defaultValue={["apple", "banana"]}
        {...args}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select fruits">
            {(value: string[]) => {
              if (value.length === 0) {
                return "Select fruits"
              }
              if (value.length === 1) {
                return fruits.find((fruit) => fruit.value === value[0])?.label
              }
              return `${value.length} fruits selected`
            }}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {fruits.map((fruit) => (
            <SelectItem key={fruit.value} value={fruit.value}>
              {fruit.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  },
}

export const NameWithEmail: Story = {
  render: (args) => (
    <Select defaultValue="jane" {...args}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select a member">
          {(value) => teamMembers.find((member) => member.id === value)?.name}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="min-w-(--anchor-width)">
        {teamMembers.map((member) => (
          <SelectItem key={member.id} value={member.id} label={member.name}>
            <MemberOption name={member.name} email={member.email} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
}

export const WithGroups: Story = {
  render: (args) => (
    <Select defaultValue="est" {...args}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select timezone" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>North America</SelectLabel>
          <SelectItem value="est">Eastern Standard Time (EST)</SelectItem>
          <SelectItem value="cst">Central Standard Time (CST)</SelectItem>
          <SelectItem value="pst">Pacific Standard Time (PST)</SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>Europe</SelectLabel>
          <SelectItem value="gmt">Greenwich Mean Time (GMT)</SelectItem>
          <SelectItem value="cet">Central European Time (CET)</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
}

export const Disabled: Story = {
  render: (args) => (
    <Select defaultValue="apple" disabled {...args}>
      <SelectTrigger>
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
      </SelectContent>
    </Select>
  ),
}

export const Invalid: Story = {
  render: (args) => (
    <Select {...args}>
      <SelectTrigger aria-invalid>
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
      </SelectContent>
    </Select>
  ),
}

export const WithLabel: Story = {
  render: (args) => (
    <div className="flex flex-col gap-2">
      <label htmlFor="role-select" className="text-sm font-medium">
        Role
      </label>
      <Select defaultValue="editor" {...args}>
        <SelectTrigger id="role-select" className="w-full">
          <SelectValue placeholder="Select a role" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="admin">Admin</SelectItem>
          <SelectItem value="editor">Editor</SelectItem>
          <SelectItem value="viewer">Viewer</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
}
