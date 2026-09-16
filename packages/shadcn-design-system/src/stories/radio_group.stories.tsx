import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { fn } from 'storybook/test'

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '../components/ui/field.tsx'
import { RadioGroup, RadioGroupItem } from '../components/ui/radio_group.tsx'

const meta = {
  title: 'UI/Radio Group',
  component: RadioGroup,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    onValueChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RadioGroup>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => (
    <RadioGroup defaultValue="comfortable" {...args}>
      <Field orientation="horizontal">
        <RadioGroupItem value="default" id="radio-default" />
        <FieldLabel htmlFor="radio-default">Default</FieldLabel>
      </Field>
      <Field orientation="horizontal">
        <RadioGroupItem value="comfortable" id="radio-comfortable" />
        <FieldLabel htmlFor="radio-comfortable">Comfortable</FieldLabel>
      </Field>
      <Field orientation="horizontal">
        <RadioGroupItem value="compact" id="radio-compact" />
        <FieldLabel htmlFor="radio-compact">Compact</FieldLabel>
      </Field>
    </RadioGroup>
  ),
}

export const WithDescriptions: Story = {
  render: (args) => (
    <RadioGroup defaultValue="pro" {...args}>
      <Field orientation="horizontal">
        <RadioGroupItem value="plus" id="radio-plus" />
        <FieldContent>
          <FieldLabel htmlFor="radio-plus">Plus</FieldLabel>
          <FieldDescription>For individuals and small teams.</FieldDescription>
        </FieldContent>
      </Field>
      <Field orientation="horizontal">
        <RadioGroupItem value="pro" id="radio-pro" />
        <FieldContent>
          <FieldLabel htmlFor="radio-pro">Pro</FieldLabel>
          <FieldDescription>For growing businesses.</FieldDescription>
        </FieldContent>
      </Field>
      <Field orientation="horizontal">
        <RadioGroupItem value="enterprise" id="radio-enterprise" />
        <FieldContent>
          <FieldLabel htmlFor="radio-enterprise">Enterprise</FieldLabel>
          <FieldDescription>For large teams and enterprises.</FieldDescription>
        </FieldContent>
      </Field>
    </RadioGroup>
  ),
}

export const WithFieldSet: Story = {
  render: (args) => (
    <FieldSet>
      <FieldLegend>Battery level</FieldLegend>
      <FieldDescription>Choose your preferred battery level.</FieldDescription>
      <RadioGroup defaultValue="medium" {...args}>
        <Field orientation="horizontal">
          <RadioGroupItem value="high" id="radio-high" />
          <FieldLabel htmlFor="radio-high">High</FieldLabel>
        </Field>
        <Field orientation="horizontal">
          <RadioGroupItem value="medium" id="radio-medium" />
          <FieldLabel htmlFor="radio-medium">Medium</FieldLabel>
        </Field>
        <Field orientation="horizontal">
          <RadioGroupItem value="low" id="radio-low" />
          <FieldLabel htmlFor="radio-low">Low</FieldLabel>
        </Field>
      </RadioGroup>
    </FieldSet>
  ),
}

export const Disabled: Story = {
  render: (args) => (
    <RadioGroup defaultValue="option-1" disabled {...args}>
      <Field orientation="horizontal" data-disabled>
        <RadioGroupItem value="option-1" id="radio-option-1" disabled />
        <FieldLabel htmlFor="radio-option-1">Option 1</FieldLabel>
      </Field>
      <Field orientation="horizontal" data-disabled>
        <RadioGroupItem value="option-2" id="radio-option-2" disabled />
        <FieldLabel htmlFor="radio-option-2">Option 2</FieldLabel>
      </Field>
      <Field orientation="horizontal" data-disabled>
        <RadioGroupItem value="option-3" id="radio-option-3" disabled />
        <FieldLabel htmlFor="radio-option-3">Option 3</FieldLabel>
      </Field>
    </RadioGroup>
  ),
}

export const Invalid: Story = {
  render: (args) => (
    <FieldSet>
      <FieldLegend>Notification preferences</FieldLegend>
      <FieldDescription>Choose how you want to receive notifications.</FieldDescription>
      <RadioGroup aria-invalid {...args}>
        <Field orientation="horizontal" data-invalid>
          <RadioGroupItem value="email" id="radio-email" aria-invalid />
          <FieldLabel htmlFor="radio-email">Email only</FieldLabel>
        </Field>
        <Field orientation="horizontal" data-invalid>
          <RadioGroupItem value="sms" id="radio-sms" aria-invalid />
          <FieldLabel htmlFor="radio-sms">SMS only</FieldLabel>
        </Field>
        <Field orientation="horizontal" data-invalid>
          <RadioGroupItem value="both" id="radio-both" aria-invalid />
          <FieldLabel htmlFor="radio-both">Both email and SMS</FieldLabel>
        </Field>
      </RadioGroup>
    </FieldSet>
  ),
}

export const Controlled: Story = {
  render: (args) => {
    const [value, setValue] = useState('comfortable')
    const { onValueChange } = args

    return (
      <div className="flex flex-col gap-4">
        <RadioGroup
          value={value}
          onValueChange={(nextValue, eventDetails) => {
            setValue(typeof nextValue === 'string' ? nextValue : 'comfortable')
            onValueChange?.(nextValue, eventDetails)
          }}
        >
          <Field orientation="horizontal">
            <RadioGroupItem value="default" id="radio-controlled-default" />
            <FieldLabel htmlFor="radio-controlled-default">Default</FieldLabel>
          </Field>
          <Field orientation="horizontal">
            <RadioGroupItem value="comfortable" id="radio-controlled-comfortable" />
            <FieldLabel htmlFor="radio-controlled-comfortable">Comfortable</FieldLabel>
          </Field>
          <Field orientation="horizontal">
            <RadioGroupItem value="compact" id="radio-controlled-compact" />
            <FieldLabel htmlFor="radio-controlled-compact">Compact</FieldLabel>
          </Field>
        </RadioGroup>
        <p className="text-sm text-muted-foreground">Selected: {value}</p>
      </div>
    )
  },
}
