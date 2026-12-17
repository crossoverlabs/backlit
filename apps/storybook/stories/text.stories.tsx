import type { Meta, StoryObj } from '@storybook/react-vite'

import { FieldStory } from '../src/field_story.tsx'
import { textField } from '../src/fields.ts'

const meta = {
  title: 'Fields/Text',
  component: FieldStory,
} satisfies Meta<typeof FieldStory>

export default meta

type Story = StoryObj<typeof meta>

const paragraph =
  'The order left the warehouse on Monday. The courier gave a delivery window of two days, and the customer asked for a call before the delivery.'

export const SummaryPlain: Story = {
  args: { field: textField({ role: 'summary', variant: 'plain' }), value: 'Shipped' },
}

export const SummaryBadge: Story = {
  args: { field: textField({ role: 'summary', variant: 'badge' }), value: 'Shipped' },
}

export const SummaryIndicator: Story = {
  args: { field: textField({ role: 'summary', variant: 'indicator' }), value: 'Shipped' },
}

export const DetailPlain: Story = {
  args: { field: textField({ role: 'detail', variant: 'plain' }), value: paragraph },
}

export const DetailBadge: Story = {
  args: { field: textField({ role: 'detail', variant: 'badge' }), value: 'Shipped' },
}

export const DetailIndicator: Story = {
  args: { field: textField({ role: 'detail', variant: 'indicator' }), value: paragraph },
}

/** Override the tone for one record by passing `{ value, tone }`. */
export const SummaryBadgeRecordTone: Story = {
  args: {
    field: textField({ role: 'summary', variant: 'badge' }),
    value: { value: 'Overdue', tone: 'danger' },
  },
}

export const SummaryBadgeNeutral: Story = {
  args: {
    field: textField({ role: 'summary', variant: 'badge', tone: 'neutral' }),
    value: 'Draft',
  },
}

export const SummaryBadgeInfo: Story = {
  args: { field: textField({ role: 'summary', variant: 'badge', tone: 'info' }), value: 'Pending' },
}

export const SummaryBadgeSuccess: Story = {
  args: { field: textField({ role: 'summary', variant: 'badge', tone: 'success' }), value: 'Paid' },
}

export const SummaryBadgeWarning: Story = {
  args: { field: textField({ role: 'summary', variant: 'badge', tone: 'warning' }), value: 'Late' },
}

export const SummaryBadgeDanger: Story = {
  args: {
    field: textField({ role: 'summary', variant: 'badge', tone: 'danger' }),
    value: 'Failed',
  },
}

export const SummaryIndicatorNeutral: Story = {
  args: {
    field: textField({ role: 'summary', variant: 'indicator', tone: 'neutral' }),
    value: 'Draft',
  },
}

export const SummaryIndicatorInfo: Story = {
  args: {
    field: textField({ role: 'summary', variant: 'indicator', tone: 'info' }),
    value: 'Pending',
  },
}

export const SummaryIndicatorSuccess: Story = {
  args: {
    field: textField({ role: 'summary', variant: 'indicator', tone: 'success' }),
    value: 'Paid',
  },
}

export const SummaryIndicatorWarning: Story = {
  args: {
    field: textField({ role: 'summary', variant: 'indicator', tone: 'warning' }),
    value: 'Late',
  },
}

export const SummaryIndicatorDanger: Story = {
  args: {
    field: textField({ role: 'summary', variant: 'indicator', tone: 'danger' }),
    value: 'Failed',
  },
}

export const DetailBadgeNeutral: Story = {
  args: { field: textField({ role: 'detail', variant: 'badge', tone: 'neutral' }), value: 'Draft' },
}

export const DetailBadgeInfo: Story = {
  args: { field: textField({ role: 'detail', variant: 'badge', tone: 'info' }), value: 'Pending' },
}

export const DetailBadgeSuccess: Story = {
  args: { field: textField({ role: 'detail', variant: 'badge', tone: 'success' }), value: 'Paid' },
}

export const DetailBadgeWarning: Story = {
  args: { field: textField({ role: 'detail', variant: 'badge', tone: 'warning' }), value: 'Late' },
}

export const DetailBadgeDanger: Story = {
  args: { field: textField({ role: 'detail', variant: 'badge', tone: 'danger' }), value: 'Failed' },
}

export const DetailIndicatorNeutral: Story = {
  args: {
    field: textField({ role: 'detail', variant: 'indicator', tone: 'neutral' }),
    value: paragraph,
  },
}

export const DetailIndicatorInfo: Story = {
  args: {
    field: textField({ role: 'detail', variant: 'indicator', tone: 'info' }),
    value: paragraph,
  },
}

export const DetailIndicatorSuccess: Story = {
  args: {
    field: textField({ role: 'detail', variant: 'indicator', tone: 'success' }),
    value: paragraph,
  },
}

export const DetailIndicatorWarning: Story = {
  args: {
    field: textField({ role: 'detail', variant: 'indicator', tone: 'warning' }),
    value: paragraph,
  },
}

export const DetailIndicatorDanger: Story = {
  args: {
    field: textField({ role: 'detail', variant: 'indicator', tone: 'danger' }),
    value: paragraph,
  },
}

export const InputInput: Story = {
  name: 'Single-line input',
  args: { field: textField({ role: 'input', variant: 'input' }), value: 'Shipped' },
}

export const InputInputEmpty: Story = {
  name: 'Empty input',
  args: { field: textField({ role: 'input', variant: 'input' }), value: null },
}

export const InputInputDisabled: Story = {
  name: 'Disabled input',
  args: { field: textField({ role: 'input', variant: 'input' }), value: 'Shipped', disabled: true },
}

export const InputTextarea: Story = {
  args: { field: textField({ role: 'input', variant: 'textarea' }), value: paragraph },
}

export const InputTextareaEmpty: Story = {
  args: { field: textField({ role: 'input', variant: 'textarea' }), value: null },
}

export const InputTextareaDisabled: Story = {
  args: {
    field: textField({ role: 'input', variant: 'textarea' }),
    value: paragraph,
    disabled: true,
  },
}
