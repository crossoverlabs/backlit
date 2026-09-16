import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ComponentProps } from 'react'
import { fn } from 'storybook/test'

import { DateTimeField } from '../components/ui/date_time_field.tsx'
import { Field, FieldDescription } from '../components/ui/field.tsx'

/**
 * Holds the date and time for a story. The field is always controlled, so
 * something above it must keep the value.
 */
function Sample({
  initial,
  onValueChange,
  ...props
}: Omit<ComponentProps<typeof DateTimeField>, 'value' | 'onValueChange'> & {
  initial?: string | undefined
  onValueChange?: ((value: string | undefined) => void) | undefined
}) {
  const [value, setValue] = useState<string | undefined>(initial)

  return (
    <DateTimeField
      {...props}
      value={value}
      onValueChange={(next) => {
        setValue(next)
        onValueChange?.(next)
      }}
    />
  )
}

const meta = {
  title: 'UI/Date Time Field',
  component: DateTimeField,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'primary'],
    },
    granularity: {
      control: 'select',
      options: ['hour', 'minute', 'second'],
    },
    hourCycle: {
      control: 'select',
      options: [12, 24],
    },
  },
  args: {
    value: '2026-09-16T14:30:00',
    onValueChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  render: function Render(args) {
    const [value, setValue] = useState<string | undefined>(args.value)

    return (
      <DateTimeField
        {...args}
        value={value}
        onValueChange={(next) => {
          setValue(next)
          args.onValueChange(next)
        }}
      />
    )
  },
} satisfies Meta<typeof DateTimeField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/**
 * With no value, every part shows its own placeholder. Type a number to fill
 * the part under the cursor, and the cursor moves on by itself.
 */
export const Empty: Story = {
  args: {
    value: undefined,
  },
}

/**
 * The value is an ISO date and time. The date type of the primitive stays
 * inside the component, so a caller reads and writes plain text. The
 * millisecond is always cut.
 */
export const IsoValue: Story = {
  render: function IsoValueStory(args) {
    const [value, setValue] = useState<string | undefined>(args.value)

    return (
      <div className="flex flex-col gap-3">
        <DateTimeField
          {...args}
          value={value}
          onValueChange={(next) => {
            setValue(next)
            args.onValueChange(next)
          }}
        />
        <p className="text-sm text-muted-foreground">
          The value is <span className="font-medium text-foreground">{value ?? 'empty'}</span>.
        </p>
      </div>
    )
  },
}

/**
 * `granularity` sets the smallest part shown. It is `minute` by default. Use
 * `hour` for a cutoff, and `second` for a record that needs the second.
 */
export const Granularity: Story = {
  parameters: {
    layout: 'padded',
  },
  decorators: [],
  render: (args) => (
    <div className="flex flex-col gap-4">
      <div className="flex w-80 flex-col gap-2">
        <p className="text-sm font-medium">hour</p>
        <Sample {...args} granularity="hour" initial={args.value} />
      </div>
      <div className="flex w-80 flex-col gap-2">
        <p className="text-sm font-medium">minute</p>
        <Sample {...args} granularity="minute" initial={args.value} />
      </div>
      <div className="flex w-80 flex-col gap-2">
        <p className="text-sm font-medium">second</p>
        <Sample {...args} granularity="second" initial={args.value} />
      </div>
    </div>
  ),
}

/**
 * `hourCycle` sets a 12 or a 24 hour clock. Without it, the locale decides.
 */
export const HourCycle: Story = {
  parameters: {
    layout: 'padded',
  },
  decorators: [],
  render: (args) => (
    <div className="flex flex-col gap-4">
      <div className="flex w-80 flex-col gap-2">
        <p className="text-sm font-medium">12</p>
        <Sample {...args} hourCycle={12} initial={args.value} />
      </div>
      <div className="flex w-80 flex-col gap-2">
        <p className="text-sm font-medium">24</p>
        <Sample {...args} hourCycle={24} initial={args.value} />
      </div>
    </div>
  ),
}

/**
 * The grid gives a date only, so the field keeps the time that is already
 * there. Type a time, open the grid, and pick another day: the time stays.
 * An empty field starts at midnight.
 */
export const PickKeepsTheTime: Story = {
  render: function PickKeepsTheTimeStory(args) {
    const [value, setValue] = useState<string | undefined>(args.value)

    return (
      <div className="flex flex-col gap-3">
        <DateTimeField
          {...args}
          value={value}
          onValueChange={(next) => {
            setValue(next)
            args.onValueChange(next)
          }}
        />
        <p className="text-sm text-muted-foreground">
          The value is <span className="font-medium text-foreground">{value ?? 'empty'}</span>.
        </p>
      </div>
    )
  },
}

/**
 * The field draws its own label, because its parts are not a labelable
 * element and a `label` beside it cannot name them. It still sits in a
 * `Field`, which gives it the description and the layout.
 */
export const InAForm: Story = {
  render: (args) => (
    <Field>
      <Sample {...args} label="Sends at" initial={args.value} />
      <FieldDescription>The moment the message goes out.</FieldDescription>
    </Field>
  ),
}

/**
 * A date outside the bounds is disabled: the keyboard skips it and the grid
 * will not navigate past it.
 */
export const MinAndMax: Story = {
  args: {
    min: '2026-09-08T09:00:00',
    max: '2026-09-24T17:00:00',
  },
}

/**
 * Days of the week that cannot be picked, counted from 0 for Sunday. They
 * stay reachable in the grid and draw struck in the destructive colour.
 */
export const UnavailableWeekdays: Story = {
  args: {
    unavailableWeekdays: [0, 6],
  },
}

/**
 * Named dates, such as the days a service is closed.
 */
export const UnavailableDates: Story = {
  args: {
    unavailableDates: ['2026-09-10', '2026-09-11', '2026-09-21'],
  },
}

/**
 * The variant sets the colour family of the part under the cursor and of the
 * selection in the grid.
 */
export const ColourFamilies: Story = {
  parameters: {
    layout: 'padded',
  },
  decorators: [],
  render: (args) => (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex w-80 flex-col gap-2">
        <p className="text-sm font-medium">default</p>
        <Sample {...args} initial={args.value} />
      </div>
      <div className="flex w-80 flex-col gap-2">
        <p className="text-sm font-medium">primary</p>
        <Sample {...args} variant="primary" initial={args.value} />
      </div>
    </div>
  ),
}

export const Invalid: Story = {
  args: {
    isInvalid: true,
  },
}

export const Disabled: Story = {
  args: {
    isDisabled: true,
  },
}

export const ReadOnly: Story = {
  args: {
    isReadOnly: true,
  },
}
