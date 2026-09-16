import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ComponentProps } from 'react'
import { fn } from 'storybook/test'

import { DateField } from '../components/ui/date_field.tsx'
import { Field, FieldDescription } from '../components/ui/field.tsx'

/**
 * Holds the date for a story. The field is always controlled, so something
 * above it must keep the value.
 */
function Sample({
  initial,
  onValueChange,
  ...props
}: Omit<ComponentProps<typeof DateField>, 'value' | 'onValueChange'> & {
  initial?: string | undefined
  onValueChange?: ((value: string | undefined) => void) | undefined
}) {
  const [value, setValue] = useState<string | undefined>(initial)

  return (
    <DateField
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
  title: 'UI/Date Field',
  component: DateField,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'primary'],
    },
  },
  args: {
    value: '2026-09-16',
    onValueChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-64">
        <Story />
      </div>
    ),
  ],
  render: function Render(args) {
    const [value, setValue] = useState<string | undefined>(args.value)

    return (
      <DateField
        {...args}
        value={value}
        onValueChange={(next) => {
          setValue(next)
          args.onValueChange(next)
        }}
      />
    )
  },
} satisfies Meta<typeof DateField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/**
 * With no date, every part shows its own placeholder. Type a number to fill
 * the part under the cursor, and the cursor moves on by itself.
 */
export const Empty: Story = {
  args: {
    value: undefined,
  },
}

/**
 * The value is an ISO date. The date type of the primitive stays inside the
 * component, so a caller reads and writes plain text.
 */
export const IsoValue: Story = {
  render: function IsoValueStory(args) {
    const [value, setValue] = useState<string | undefined>(args.value)

    return (
      <div className="flex flex-col gap-3">
        <DateField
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
      <Sample {...args} label="Starts on" initial={args.value} />
      <FieldDescription>The first day the price applies.</FieldDescription>
    </Field>
  ),
}

/**
 * A date outside the bounds is disabled: the keyboard skips it and the grid
 * will not navigate past it.
 */
export const MinAndMax: Story = {
  args: {
    min: '2026-09-08',
    max: '2026-09-24',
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
      <div className="flex w-64 flex-col gap-2">
        <p className="text-sm font-medium">default</p>
        <Sample {...args} initial={args.value} />
      </div>
      <div className="flex w-64 flex-col gap-2">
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
