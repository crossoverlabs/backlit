import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import {
  getLocalTimeZone,
  isWeekend,
  parseDate,
  today,
  type DateValue,
} from '@internationalized/date'
import { fn } from 'storybook/test'

import { Calendar, RangeCalendar } from '../components/ui/calendar.tsx'

const meta = {
  title: 'UI/Calendar',
  component: Calendar,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    onChange: fn(),
  },
} satisfies Meta<typeof Calendar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => <Calendar {...args} defaultValue={today(getLocalTimeZone())} />,
}

/**
 * The value is the primitive's own date type. The date picker above the grid
 * is where ISO text becomes a date, so a date is converted once.
 */
export const Controlled: Story = {
  render: function ControlledStory(args) {
    const [value, setValue] = useState<DateValue | null>(() => parseDate('2026-09-16'))

    return (
      <div className="flex flex-col items-start gap-3">
        <Calendar
          {...args}
          value={value}
          onChange={(next) => {
            setValue(next)
            args.onChange?.(next)
          }}
        />
        <p className="text-sm text-muted-foreground">
          The value is <span className="font-medium text-foreground">{value?.toString()}</span>.
        </p>
      </div>
    )
  },
}

/**
 * A date outside the bounds is disabled: the keyboard skips it, and it draws
 * dim. The navigation stops at the bounds as well.
 */
export const MinAndMax: Story = {
  render: (args) => (
    <Calendar
      {...args}
      defaultValue={parseDate('2026-09-16')}
      minValue={parseDate('2026-09-08')}
      maxValue={parseDate('2026-09-24')}
    />
  ),
}

/**
 * A weekend stays focusable and draws with a line through it, so a person
 * who reaches it is told why it cannot be picked. Which days count as the
 * weekend comes from the locale, not from fixed numbers.
 */
export const WeekendsUnavailable: Story = {
  render: (args) => (
    <Calendar
      {...args}
      defaultValue={parseDate('2026-09-16')}
      isDateUnavailable={(date) => isWeekend(date, 'en-US')}
    />
  ),
}

/**
 * Named dates, such as the days a service is closed.
 */
export const DatesUnavailable: Story = {
  render: (args) => {
    const closed = ['2026-09-10', '2026-09-11', '2026-09-21']

    return (
      <Calendar
        {...args}
        defaultValue={parseDate('2026-09-16')}
        isDateUnavailable={(date) => closed.includes(date.toString())}
      />
    )
  },
}

export const Disabled: Story = {
  render: (args) => <Calendar {...args} defaultValue={parseDate('2026-09-16')} isDisabled />,
}

/**
 * The variant sets the colour family of the hover and of the selection.
 * `default` takes the colour of the default button, and `primary` takes the
 * colour of the primary button.
 *
 * The weekends are unavailable in both, to show the destructive colour
 * beside each family.
 */
export const ColourFamilies: Story = {
  parameters: {
    layout: 'padded',
  },
  render: (args) => (
    <div className="flex flex-wrap items-start gap-10">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">default</p>
        <Calendar
          {...args}
          defaultValue={parseDate('2026-09-16')}
          isDateUnavailable={(date) => isWeekend(date, 'en-US')}
        />
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">primary</p>
        <Calendar
          {...args}
          variant="primary"
          defaultValue={parseDate('2026-09-16')}
          isDateUnavailable={(date) => isWeekend(date, 'en-US')}
        />
      </div>
    </div>
  ),
}

/**
 * A range of dates. The first click sets the start and the second sets the
 * end. The days between them join into one band.
 */
export const Range: Story = {
  render: () => (
    <RangeCalendar
      aria-label="Finished"
      defaultValue={{ start: parseDate('2026-09-14'), end: parseDate('2026-09-18') }}
    />
  ),
}
