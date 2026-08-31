import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { fn } from "storybook/test"

import { Rating, RatingItem, RatingLabel } from "@/components/ui/rating"

const meta = {
  title: "UI/Rating",
  component: Rating,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  args: {
    onValueChange: fn(),
  },
} satisfies Meta<typeof Rating>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => (
    <Rating defaultValue={3.5} {...args}>
      <RatingItem value={1} />
      <RatingItem value={2} />
      <RatingItem value={3} />
      <RatingItem value={4} />
      <RatingItem value={5} />
    </Rating>
  ),
}

export const HalfStep: Story = {
  render: (args) => (
    <Rating defaultValue={3.5} {...args}>
      <RatingItem value={1} />
      <RatingItem value={2} />
      <RatingItem value={3} />
      <RatingItem value={4} />
      <RatingItem value={5} />
      <RatingLabel>Click left or right half of a star</RatingLabel>
    </Rating>
  ),
}

export const WithLabel: Story = {
  render: (args) => (
    <Rating defaultValue={4} {...args}>
      <RatingItem value={1} />
      <RatingItem value={2} />
      <RatingItem value={3} />
      <RatingItem value={4} />
      <RatingItem value={5} />
      <RatingLabel>4.0 (128 reviews)</RatingLabel>
    </Rating>
  ),
}

export const ReadOnly: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      {[5, 4.5, 3.5, 2.5, 0].map((value) => (
        <Rating key={value} value={value} readOnly>
          <RatingItem value={1} />
          <RatingItem value={2} />
          <RatingItem value={3} />
          <RatingItem value={4} />
          <RatingItem value={5} />
          <RatingLabel>{value.toFixed(1)}</RatingLabel>
        </Rating>
      ))}
    </div>
  ),
}

export const Sizes: Story = {
  render: (args) => (
    <div className="flex flex-col items-start gap-4">
      <Rating size="sm" defaultValue={4.5} {...args}>
        <RatingItem value={1} />
        <RatingItem value={2} />
        <RatingItem value={3} />
        <RatingItem value={4} />
        <RatingItem value={5} />
        <RatingLabel>4.5</RatingLabel>
      </Rating>
      <Rating defaultValue={4.5} {...args}>
        <RatingItem value={1} />
        <RatingItem value={2} />
        <RatingItem value={3} />
        <RatingItem value={4} />
        <RatingItem value={5} />
        <RatingLabel>4.5</RatingLabel>
      </Rating>
      <Rating size="lg" defaultValue={4.5} {...args}>
        <RatingItem value={1} />
        <RatingItem value={2} />
        <RatingItem value={3} />
        <RatingItem value={4} />
        <RatingItem value={5} />
        <RatingLabel>4.5</RatingLabel>
      </Rating>
    </div>
  ),
}

export const Disabled: Story = {
  render: (args) => (
    <Rating defaultValue={2} disabled {...args}>
      <RatingItem value={1} />
      <RatingItem value={2} />
      <RatingItem value={3} />
      <RatingItem value={4} />
      <RatingItem value={5} />
    </Rating>
  ),
}

export const TenStars: Story = {
  render: (args) => (
    <Rating defaultValue={7} {...args}>
      {Array.from({ length: 10 }, (_, index) => (
        <RatingItem key={index} value={index + 1} />
      ))}
    </Rating>
  ),
}

export const Controlled: Story = {
  render: (args) => {
    const [value, setValue] = useState(3.5)
    const { onValueChange } = args

    return (
      <div className="flex flex-col items-center gap-4">
        <Rating
          value={value}
          onValueChange={(nextValue) => {
            setValue(nextValue)
            onValueChange?.(nextValue)
          }}
        >
          <RatingItem value={1} />
          <RatingItem value={2} />
          <RatingItem value={3} />
          <RatingItem value={4} />
          <RatingItem value={5} />
        </Rating>
        <p className="text-sm text-muted-foreground">
          Selected: {value.toFixed(1)}
        </p>
      </div>
    )
  },
}
