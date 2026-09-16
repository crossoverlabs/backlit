import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { fn } from 'storybook/test'

import { Field, FieldDescription } from '../components/ui/field.tsx'
import { Slider, SliderLabel, SliderValue } from '../components/ui/slider.tsx'

const meta = {
  title: 'UI/Slider',
  component: Slider,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    min: 0,
    max: 100,
    step: 1,
    onValueChange: fn(),
    onValueCommitted: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Slider>

export default meta
type Story = StoryObj<typeof meta>

/**
 * One thumb. The value is a number, and `onValueChange` answers with a
 * number.
 */
export const Default: Story = {
  render: (args) => <Slider {...args} aria-label="Volume" defaultValue={40} />,
}

/**
 * Two thumbs. The count comes from the value, so an array of two numbers
 * draws a range. There is no second component.
 */
export const Range: Story = {
  render: (args) => <Slider {...args} aria-label="Price" defaultValue={[20, 70]} />,
}

/**
 * `SliderLabel` names the slider. It is not a `label` element, because a
 * range holds one input for each thumb and a `label` names one element. The
 * primitive ties it to every thumb.
 */
export const WithLabelAndValue: Story = {
  render: (args) => (
    <Slider {...args} defaultValue={[20, 70]}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <SliderLabel>Price</SliderLabel>
        <SliderValue>
          {(formatted) => (
            <>
              {formatted[0]} to {formatted[1]}
            </>
          )}
        </SliderValue>
      </div>
    </Slider>
  ),
}

/**
 * `step` sets the smallest move. `largeStep` sets the move for Page Up and
 * Page Down, and for Shift with an arrow key. It is 10 by default.
 */
export const Steps: Story = {
  render: (args) => (
    <Slider {...args} aria-label="Rate" defaultValue={50} step={5} largeStep={25}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <SliderLabel>Rate</SliderLabel>
        <SliderValue />
      </div>
    </Slider>
  ),
}

/**
 * `minStepsBetweenValues` keeps a gap between the thumbs of a range, so the
 * two ends cannot meet.
 */
export const MinimumGap: Story = {
  render: (args) => (
    <Slider
      {...args}
      aria-label="Range with a gap"
      defaultValue={[30, 60]}
      minStepsBetweenValues={10}
    />
  ),
}

/**
 * `onValueChange` answers on every move, including each frame of a drag.
 * `onValueCommitted` answers only when the move ends. Use the second one
 * when the answer is costly, such as a filter that writes to the address of
 * the page.
 */
export const ChangeAndCommit: Story = {
  render: function ChangeAndCommitStory(args) {
    const [live, setLive] = useState(40)
    const [committed, setCommitted] = useState(40)

    return (
      <div className="flex flex-col gap-3">
        <Slider<number>
          min={args.min}
          max={args.max}
          step={args.step}
          aria-label="Quality"
          value={live}
          onValueChange={(next, details) => {
            setLive(next)
            args.onValueChange?.(next, details)
          }}
          onValueCommitted={(next, details) => {
            setCommitted(next)
            args.onValueCommitted?.(next, details)
          }}
        />
        <p className="text-sm text-muted-foreground">
          Moving <span className="font-medium text-foreground">{live}</span>, committed{' '}
          <span className="font-medium text-foreground">{committed}</span>.
        </p>
      </div>
    )
  },
}

/**
 * The slider stands up. The control takes its height from its parent, and it
 * is at least 11rem tall.
 */
export const Vertical: Story = {
  parameters: {
    layout: 'padded',
  },
  decorators: [],
  render: (args) => (
    <div className="flex h-64 gap-8">
      <Slider {...args} aria-label="Left" orientation="vertical" defaultValue={40} />
      <Slider {...args} aria-label="Right" orientation="vertical" defaultValue={[20, 70]} />
    </div>
  ),
}

/**
 * The slider sits in a `Field`, which gives it the description and the
 * layout. The name comes from `SliderLabel`, not from `FieldLabel`.
 */
export const InAForm: Story = {
  render: (args) => (
    <Field>
      <Slider {...args} defaultValue={60}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <SliderLabel>Budget</SliderLabel>
          <SliderValue />
        </div>
      </Slider>
      <FieldDescription>The largest amount to spend each month.</FieldDescription>
    </Field>
  ),
}

export const Disabled: Story = {
  render: (args) => <Slider {...args} aria-label="Volume" defaultValue={40} disabled />,
}
