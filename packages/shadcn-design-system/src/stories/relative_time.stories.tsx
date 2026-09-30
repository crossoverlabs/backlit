import type { Meta, StoryObj } from '@storybook/react-vite'

import { RelativeTime } from '../components/ui/relative_time.tsx'

/** The present of every story, so the text is the same on every run. */
const NOW = '2026-09-28T14:32:00.000Z'

function minutesFromNow(minutes: number): string {
  return new Date(Date.parse(NOW) + minutes * 60_000).toISOString()
}

const meta = {
  title: 'UI/Relative Time',
  component: RelativeTime,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    value: minutesFromNow(-20),
    now: NOW,
  },
} satisfies Meta<typeof RelativeTime>

export default meta
type Story = StoryObj<typeof meta>

/** A phrase inside seven days, a medium date outside. Hover or focus it for the full date. */
export const Relative: Story = {
  render: () => (
    <div className="flex flex-col gap-2 text-sm">
      <RelativeTime value={minutesFromNow(-0.5)} now={NOW} />
      <RelativeTime value={minutesFromNow(-20)} now={NOW} />
      <RelativeTime value={minutesFromNow(180)} now={NOW} />
      <RelativeTime value={minutesFromNow(-3 * 1_440)} now={NOW} />
      <RelativeTime value={minutesFromNow(-30 * 1_440)} now={NOW} />
    </div>
  ),
}

/** The time left, a warning within 15 minutes, and a danger after the time, as text and as a badge. */
export const Deadline: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
      {[85, 12, -20, 1_700].map((minutes) => (
        <div key={minutes} className="contents">
          <RelativeTime
            value={minutesFromNow(minutes)}
            now={NOW}
            variant="deadline"
            warnWithin={15 * 60}
          />
          <RelativeTime
            value={minutesFromNow(minutes)}
            now={NOW}
            variant="deadline"
            warnWithin={15 * 60}
            look="badge"
          />
        </div>
      ))}
    </div>
  ),
}

/** A time that grows older: a warning after one hour, a danger after one day. */
export const Age: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
      {[-5, -90, -2 * 1_440].map((minutes) => (
        <div key={minutes} className="contents">
          <RelativeTime
            value={minutesFromNow(minutes)}
            now={NOW}
            variant="age"
            warnAfter={3_600}
            dangerAfter={86_400}
          />
          <RelativeTime
            value={minutesFromNow(minutes)}
            now={NOW}
            variant="age"
            warnAfter={3_600}
            dangerAfter={86_400}
            look="badge"
          />
        </div>
      ))}
    </div>
  ),
}
