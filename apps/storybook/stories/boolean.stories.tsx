import type { Meta, StoryObj } from '@storybook/react-vite'

import { FieldStory } from '../src/field_story.tsx'
import { booleanField } from '../src/fields.ts'

const meta = {
  title: 'Fields/Boolean',
  component: FieldStory,
} satisfies Meta<typeof FieldStory>

export default meta

type Story = StoryObj<typeof meta>

export const SummaryCheckTrue: Story = {
  args: { field: booleanField({ role: 'summary', variant: 'check' }), value: true },
}

export const SummaryCheckFalse: Story = {
  args: { field: booleanField({ role: 'summary', variant: 'check' }), value: false },
}

/** "Yes" in the tone `success`. */
export const SummaryBadgeTrue: Story = {
  args: { field: booleanField({ role: 'summary', variant: 'badge' }), value: true },
}

/** "No" in the tone `neutral`. */
export const SummaryBadgeFalse: Story = {
  args: { field: booleanField({ role: 'summary', variant: 'badge' }), value: false },
}

export const DetailCheckTrue: Story = {
  args: { field: booleanField({ role: 'detail', variant: 'check' }), value: true },
}

export const DetailCheckFalse: Story = {
  args: { field: booleanField({ role: 'detail', variant: 'check' }), value: false },
}

export const DetailBadgeTrue: Story = {
  args: { field: booleanField({ role: 'detail', variant: 'badge' }), value: true },
}

export const DetailBadgeFalse: Story = {
  args: { field: booleanField({ role: 'detail', variant: 'badge' }), value: false },
}

export const InputCheckbox: Story = {
  args: { field: booleanField({ role: 'input', variant: 'checkbox' }), value: false },
}

export const InputCheckboxChecked: Story = {
  args: { field: booleanField({ role: 'input', variant: 'checkbox' }), value: true },
}

export const InputCheckboxDisabled: Story = {
  args: {
    field: booleanField({ role: 'input', variant: 'checkbox' }),
    value: true,
    disabled: true,
  },
}

export const InputToggle: Story = {
  args: { field: booleanField({ role: 'input', variant: 'toggle' }), value: false },
}

export const InputToggleChecked: Story = {
  args: { field: booleanField({ role: 'input', variant: 'toggle' }), value: true },
}

export const InputToggleDisabled: Story = {
  args: { field: booleanField({ role: 'input', variant: 'toggle' }), value: true, disabled: true },
}
