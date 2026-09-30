import type { Meta, StoryObj } from '@storybook/react-vite'
import { Fragment, useState } from 'react'
import { fn } from 'storybook/test'
import { ChartBarIcon, ChartLineIcon, ChartPieIcon } from './story_icons.tsx'

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.tsx'

/*
 * Each select gets its options as `items` too, because a value such as
 * "apple" is not the text "Apple" that the trigger must show.
 */

const fruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'orange', label: 'Orange' },
  { value: 'grape', label: 'Grape' },
]

const roles = [
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor' },
  { value: 'viewer', label: 'Viewer' },
]

const charts = [
  { value: 'line', label: 'Line', icon: ChartLineIcon },
  { value: 'bar', label: 'Bar', icon: ChartBarIcon },
  { value: 'pie', label: 'Pie', icon: ChartPieIcon },
]

const timezones = [
  { value: 'est', label: 'Eastern Standard Time (EST)', region: 'North America' },
  { value: 'cst', label: 'Central Standard Time (CST)', region: 'North America' },
  { value: 'pst', label: 'Pacific Standard Time (PST)', region: 'North America' },
  { value: 'gmt', label: 'Greenwich Mean Time (GMT)', region: 'Europe' },
  { value: 'cet', label: 'Central European Time (CET)', region: 'Europe' },
]

const teamMembers = [
  { id: 'jane', name: 'Jane Cooper', email: 'jane.cooper@backlit.com' },
  { id: 'john', name: 'John Smith', email: 'john.smith@backlit.com' },
  { id: 'esther', name: 'Esther Howard', email: 'esther.howard@backlit.com' },
  { id: 'robert', name: 'Robert Fox', email: 'robert.fox@backlit.com' },
  { id: 'cameron', name: 'Cameron Williamson', email: 'cameron.w@backlit.com' },
  { id: 'courtney', name: 'Courtney Henry', email: 'courtney.h@backlit.com' },
  { id: 'darlene', name: 'Darlene Robertson', email: 'darlene.r@backlit.com' },
  { id: 'ralph', name: 'Ralph Edwards', email: 'ralph.edwards@backlit.com' },
  { id: 'bessie', name: 'Bessie Cooper', email: 'bessie.cooper@backlit.com' },
  { id: 'jerome', name: 'Jerome Bell', email: 'jerome.bell@backlit.com' },
  { id: 'kathryn', name: 'Kathryn Murphy', email: 'kathryn.m@backlit.com' },
  { id: 'marvin', name: 'Marvin McKinney', email: 'marvin.m@backlit.com' },
  { id: 'arlene', name: 'Arlene McCoy', email: 'arlene.mccoy@backlit.com' },
  { id: 'albert', name: 'Albert Flores', email: 'albert.flores@backlit.com' },
  { id: 'devon', name: 'Devon Lane', email: 'devon.lane@backlit.com' },
  { id: 'eleanor', name: 'Eleanor Pena', email: 'eleanor.pena@backlit.com' },
  { id: 'floyd', name: 'Floyd Miles', email: 'floyd.miles@backlit.com' },
  { id: 'guy', name: 'Guy Hawkins', email: 'guy.hawkins@backlit.com' },
  { id: 'jacob', name: 'Jacob Jones', email: 'jacob.jones@backlit.com' },
  { id: 'kristin', name: 'Kristin Watson', email: 'kristin.w@backlit.com' },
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
  title: 'UI/Select',
  component: Select,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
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

/** The options go to `Select` as `items`, so the trigger shows "Apple" and not "apple". */
export const Default: Story = {
  render: (args) => (
    <Select items={fruits} defaultValue="apple" {...args}>
      <SelectTrigger>
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        {fruits.map((fruit) => (
          <SelectItem key={fruit.value} value={fruit.value}>
            {fruit.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
}

export const Placeholder: Story = {
  render: (args) => (
    <Select items={fruits} {...args}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        {fruits.map((fruit) => (
          <SelectItem key={fruit.value} value={fruit.value}>
            {fruit.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
}

export const Controlled: Story = {
  render: (args) => {
    const [value, setValue] = useState<string | null>('editor')
    const { onValueChange } = args

    return (
      <div className="flex flex-col gap-2">
        <Select
          items={roles}
          value={value}
          onValueChange={(nextValue, eventDetails) => {
            setValue(typeof nextValue === 'string' ? nextValue : null)
            onValueChange?.(nextValue, eventDetails)
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a role" />
          </SelectTrigger>
          <SelectContent>
            {roles.map((role) => (
              <SelectItem key={role.value} value={role.value}>
                {role.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">Selected: {value ?? 'none'}</p>
      </div>
    )
  },
}

export const Small: Story = {
  render: (args) => (
    <Select items={roles} defaultValue="editor" {...args}>
      <SelectTrigger size="sm">
        <SelectValue placeholder="Role" />
      </SelectTrigger>
      <SelectContent>
        {roles.map((role) => (
          <SelectItem key={role.value} value={role.value}>
            {role.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
}

/** The items show an icon; the trigger shows the label of the chosen chart. */
export const WithIcons: Story = {
  render: (args) => (
    <Select items={charts} defaultValue="line" {...args}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Chart type" />
      </SelectTrigger>
      <SelectContent>
        {charts.map((chart) => (
          <SelectItem key={chart.value} value={chart.value}>
            <chart.icon />
            {chart.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
}

export const DisabledItems: Story = {
  render: (args) => (
    <Select items={fruits} defaultValue="apple" {...args}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        {fruits.map((fruit) => (
          <SelectItem key={fruit.value} value={fruit.value} disabled={fruit.value === 'grape'}>
            {fruit.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
}

/** Several values: `SelectValue` gets a function of the values as its children. */
export const Multiple: Story = {
  render: (args) => (
    <Select items={fruits} multiple defaultValue={['apple', 'banana']} {...args}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select fruits">
          {(value: string[]) => {
            if (value.length === 0) {
              return 'Select fruits'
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
  ),
}

/** The items show two lines; the trigger shows the name only, from a function. */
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
    <Select items={timezones} defaultValue="est" {...args}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select timezone" />
      </SelectTrigger>
      <SelectContent>
        {['North America', 'Europe'].map((region, index) => (
          <Fragment key={region}>
            {index > 0 ? <SelectSeparator /> : null}
            <SelectGroup>
              <SelectLabel>{region}</SelectLabel>
              {timezones
                .filter((timezone) => timezone.region === region)
                .map((timezone) => (
                  <SelectItem key={timezone.value} value={timezone.value}>
                    {timezone.label}
                  </SelectItem>
                ))}
            </SelectGroup>
          </Fragment>
        ))}
      </SelectContent>
    </Select>
  ),
}

export const Disabled: Story = {
  render: (args) => (
    <Select items={fruits} defaultValue="apple" disabled {...args}>
      <SelectTrigger>
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        {fruits.map((fruit) => (
          <SelectItem key={fruit.value} value={fruit.value}>
            {fruit.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
}

export const Invalid: Story = {
  render: (args) => (
    <Select items={fruits} {...args}>
      <SelectTrigger aria-invalid>
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        {fruits.map((fruit) => (
          <SelectItem key={fruit.value} value={fruit.value}>
            {fruit.label}
          </SelectItem>
        ))}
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
      <Select items={roles} defaultValue="editor" {...args}>
        <SelectTrigger id="role-select" className="w-full">
          <SelectValue placeholder="Select a role" />
        </SelectTrigger>
        <SelectContent>
          {roles.map((role) => (
            <SelectItem key={role.value} value={role.value}>
              {role.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  ),
}
