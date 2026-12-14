import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor } from 'storybook/test'

import { FieldStory } from '../src/field_story.tsx'
import { numberField } from '../src/fields.ts'
import { joinedText } from '../src/joined_text.ts'

const meta = {
  title: 'Fields/Number',
  component: FieldStory,
} satisfies Meta<typeof FieldStory>

export default meta

type Story = StoryObj<typeof meta>

/*
 * Each format in each role and variant that `ui` renders. `identifier` has no
 * bar and no slider, and `identifier`, `fileSize` and `duration` have no
 * compact form (decisions 0029 and 0031).
 */

export const SummaryPlainPlain: Story = {
  args: { field: numberField({ role: 'summary', variant: 'plain' }), value: 1234.5 },
}

export const SummaryPlainInteger: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', format: 'integer' }),
    value: 1234,
  },
}

export const SummaryPlainIdentifier: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', format: 'identifier', prefix: '#' }),
    value: 104213,
  },
}

export const SummaryPlainPercent: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', format: 'percent' }),
    value: 0.42,
  },
}

export const SummaryPlainCurrency: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', format: 'currency', currency: 'USD' }),
    value: 1200.5,
  },
}

export const SummaryPlainUnit: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', format: 'unit', unit: 'kilogram' }),
    value: 2.4,
  },
}

export const SummaryPlainFileSize: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', format: 'fileSize' }),
    value: 2450000,
  },
}

export const SummaryPlainDuration: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', format: 'duration' }),
    value: 187450,
  },
}

export const SummaryBarPlain: Story = {
  args: { field: numberField({ role: 'summary', variant: 'bar', max: 2000 }), value: 1234.5 },
}

export const SummaryBarInteger: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'bar', format: 'integer', max: 2000 }),
    value: 1234,
  },
}

export const SummaryBarPercent: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'bar', format: 'percent', max: 1 }),
    value: 0.42,
  },
}

export const SummaryBarCurrency: Story = {
  args: {
    field: numberField({
      role: 'summary',
      variant: 'bar',
      format: 'currency',
      currency: 'USD',
      max: 10000,
    }),
    value: 4200,
  },
}

export const SummaryBarUnit: Story = {
  args: {
    field: numberField({
      role: 'summary',
      variant: 'bar',
      format: 'unit',
      unit: 'kilogram',
      max: 10,
    }),
    value: 2.4,
  },
}

export const SummaryBarFileSize: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'bar', format: 'fileSize', max: 10000000 }),
    value: 2450000,
  },
}

export const SummaryBarDuration: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'bar', format: 'duration', max: 259200 }),
    value: 187450,
  },
}

export const SummaryCompactPlain: Story = {
  args: { field: numberField({ role: 'summary', variant: 'compact' }), value: 12480 },
}

export const SummaryCompactInteger: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'compact', format: 'integer' }),
    value: 12480,
  },
}

export const SummaryCompactPercent: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'compact', format: 'percent' }),
    value: 124.8,
  },
}

export const SummaryCompactCurrency: Story = {
  args: {
    field: numberField({
      role: 'summary',
      variant: 'compact',
      format: 'currency',
      currency: 'USD',
    }),
    value: 12480,
  },
}

export const SummaryCompactUnit: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'compact', format: 'unit', unit: 'kilogram' }),
    value: 12480,
  },
}

export const DetailPlainPlain: Story = {
  args: { field: numberField({ role: 'detail', variant: 'plain' }), value: 1234.5 },
}

export const DetailPlainInteger: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'plain', format: 'integer' }),
    value: 1234,
  },
}

export const DetailPlainIdentifier: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'plain', format: 'identifier', prefix: '#' }),
    value: 104213,
  },
}

export const DetailPlainPercent: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'plain', format: 'percent' }),
    value: 0.42,
  },
}

export const DetailPlainCurrency: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'plain', format: 'currency', currency: 'USD' }),
    value: 1200.5,
  },
}

export const DetailPlainUnit: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'plain', format: 'unit', unit: 'kilogram' }),
    value: 2.4,
  },
}

export const DetailPlainFileSize: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'plain', format: 'fileSize' }),
    value: 2450000,
  },
}

export const DetailPlainDuration: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'plain', format: 'duration' }),
    value: 187450,
  },
}

export const DetailBarPlain: Story = {
  args: { field: numberField({ role: 'detail', variant: 'bar', max: 2000 }), value: 1234.5 },
}

export const DetailBarInteger: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'bar', format: 'integer', max: 2000 }),
    value: 1234,
  },
}

export const DetailBarPercent: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'bar', format: 'percent', max: 1 }),
    value: 0.42,
  },
}

export const DetailBarCurrency: Story = {
  args: {
    field: numberField({
      role: 'detail',
      variant: 'bar',
      format: 'currency',
      currency: 'USD',
      max: 10000,
    }),
    value: 4200,
  },
}

export const DetailBarUnit: Story = {
  args: {
    field: numberField({
      role: 'detail',
      variant: 'bar',
      format: 'unit',
      unit: 'kilogram',
      max: 10,
    }),
    value: 2.4,
  },
}

export const DetailBarFileSize: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'bar', format: 'fileSize', max: 10000000 }),
    value: 2450000,
  },
}

export const DetailBarDuration: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'bar', format: 'duration', max: 259200 }),
    value: 187450,
  },
}

export const InputInputPlain: Story = {
  args: { field: numberField({ role: 'input', variant: 'input' }), value: 1234.5 },
}

export const InputInputInteger: Story = {
  args: { field: numberField({ role: 'input', variant: 'input', format: 'integer' }), value: 1234 },
}

export const InputInputIdentifier: Story = {
  args: {
    field: numberField({ role: 'input', variant: 'input', format: 'identifier', prefix: '#' }),
    value: 104213,
  },
}

export const InputInputPercent: Story = {
  args: { field: numberField({ role: 'input', variant: 'input', format: 'percent' }), value: 0.42 },
}

export const InputInputCurrency: Story = {
  args: {
    field: numberField({ role: 'input', variant: 'input', format: 'currency', currency: 'USD' }),
    value: 1200.5,
  },
}

export const InputInputUnit: Story = {
  args: {
    field: numberField({ role: 'input', variant: 'input', format: 'unit', unit: 'kilogram' }),
    value: 2.4,
  },
}

export const InputInputFileSize: Story = {
  args: {
    field: numberField({ role: 'input', variant: 'input', format: 'fileSize' }),
    value: 2450000,
  },
}

export const InputInputDuration: Story = {
  args: {
    field: numberField({ role: 'input', variant: 'input', format: 'duration' }),
    value: 187450,
  },
}

export const InputSliderPlain: Story = {
  args: {
    field: numberField({ role: 'input', variant: 'slider', min: 0, max: 2000 }),
    value: 1234.5,
  },
}

export const InputSliderInteger: Story = {
  args: {
    field: numberField({ role: 'input', variant: 'slider', format: 'integer', min: 0, max: 2000 }),
    value: 1234,
  },
}

export const InputSliderPercent: Story = {
  args: {
    field: numberField({ role: 'input', variant: 'slider', format: 'percent', min: 0, max: 1 }),
    value: 0.42,
  },
}

export const InputSliderCurrency: Story = {
  args: {
    field: numberField({
      role: 'input',
      variant: 'slider',
      format: 'currency',
      currency: 'USD',
      min: 0,
      max: 10000,
    }),
    value: 4200,
  },
}

export const InputSliderUnit: Story = {
  args: {
    field: numberField({
      role: 'input',
      variant: 'slider',
      format: 'unit',
      unit: 'kilogram',
      min: 0,
      max: 10,
    }),
    value: 2.4,
  },
}

export const InputSliderFileSize: Story = {
  args: {
    field: numberField({
      role: 'input',
      variant: 'slider',
      format: 'fileSize',
      min: 0,
      max: 10000000,
    }),
    value: 2450000,
  },
}

export const InputSliderDuration: Story = {
  args: {
    field: numberField({
      role: 'input',
      variant: 'slider',
      format: 'duration',
      min: 0,
      max: 259200,
    }),
    value: 187450,
  },
}

export const SummaryPlainToneNeutral: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', tone: 'neutral' }),
    value: 1234.5,
  },
}

export const SummaryPlainToneInfo: Story = {
  args: { field: numberField({ role: 'summary', variant: 'plain', tone: 'info' }), value: 1234.5 },
}

export const SummaryPlainToneSuccess: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', tone: 'success' }),
    value: 1234.5,
  },
}

export const SummaryPlainToneWarning: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', tone: 'warning' }),
    value: 1234.5,
  },
}

export const SummaryPlainToneDanger: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', tone: 'danger' }),
    value: 1234.5,
  },
}

export const SummaryCompactToneNeutral: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'compact', tone: 'neutral' }),
    value: 12480,
  },
}

export const SummaryCompactToneInfo: Story = {
  args: { field: numberField({ role: 'summary', variant: 'compact', tone: 'info' }), value: 12480 },
}

export const SummaryCompactToneSuccess: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'compact', tone: 'success' }),
    value: 12480,
  },
}

export const SummaryCompactToneWarning: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'compact', tone: 'warning' }),
    value: 12480,
  },
}

export const SummaryCompactToneDanger: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'compact', tone: 'danger' }),
    value: 12480,
  },
}

export const SummaryBarToneNeutral: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'bar', max: 2000, tone: 'neutral' }),
    value: 1234.5,
  },
}

export const SummaryBarToneInfo: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'bar', max: 2000, tone: 'info' }),
    value: 1234.5,
  },
}

export const SummaryBarToneSuccess: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'bar', max: 2000, tone: 'success' }),
    value: 1234.5,
  },
}

export const SummaryBarToneWarning: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'bar', max: 2000, tone: 'warning' }),
    value: 1234.5,
  },
}

export const SummaryBarToneDanger: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'bar', max: 2000, tone: 'danger' }),
    value: 1234.5,
  },
}

export const DetailBarToneNeutral: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'bar', max: 2000, tone: 'neutral' }),
    value: 1234.5,
  },
}

export const DetailBarToneInfo: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'bar', max: 2000, tone: 'info' }),
    value: 1234.5,
  },
}

export const DetailBarToneSuccess: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'bar', max: 2000, tone: 'success' }),
    value: 1234.5,
  },
}

export const DetailBarToneWarning: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'bar', max: 2000, tone: 'warning' }),
    value: 1234.5,
  },
}

export const DetailBarToneDanger: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'bar', max: 2000, tone: 'danger' }),
    value: 1234.5,
  },
}

export const DetailDurationToneNeutral: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'plain', format: 'duration', tone: 'neutral' }),
    value: 187450,
  },
}

export const DetailDurationToneInfo: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'plain', format: 'duration', tone: 'info' }),
    value: 187450,
  },
}

export const DetailDurationToneSuccess: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'plain', format: 'duration', tone: 'success' }),
    value: 187450,
  },
}

export const DetailDurationToneWarning: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'plain', format: 'duration', tone: 'warning' }),
    value: 187450,
  },
}

export const DetailDurationToneDanger: Story = {
  args: {
    field: numberField({ role: 'detail', variant: 'plain', format: 'duration', tone: 'danger' }),
    value: 187450,
  },
}

/* A number with no value, and the free text around a value. */

/** "—" in the muted colour. */
export const SummaryPlainEmpty: Story = {
  args: { field: numberField({ role: 'summary', variant: 'plain' }), value: null },
}

export const SummaryPlainAffixes: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', prefix: 'approx.', suffix: 'sets' }),
    value: 1234,
  },
}

/* The open states. Each `play` function opens the state as a person does, and waits until it is visible. */

/** The tooltip of the `compact` variant gives the full value. */
export const SummaryCompactTooltip: Story = {
  args: { field: numberField({ role: 'summary', variant: 'compact' }), value: 12480 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByText('12.5K'))
    await waitFor(() => expect(screen.getByText('12,480')).toBeVisible())
  },
}

/** The tooltip of a bar in the summary role gives the percentage and the count. */
export const SummaryBarTooltip: Story = {
  args: {
    field: numberField({
      role: 'summary',
      variant: 'bar',
      format: 'currency',
      currency: 'USD',
      max: 10000,
    }),
    value: 4200,
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByRole('meter', { name: 'Stock' }))
    await waitFor(() =>
      expect(screen.getByText(joinedText('42% · $4,200.00 / $10,000.00'))).toBeVisible()
    )
  },
}

/** The tooltip of a percentage bar in the summary role gives the percentage alone. */
export const SummaryBarPercentTooltip: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'bar', format: 'percent', max: 1 }),
    value: 0.42,
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByRole('meter', { name: 'Stock' }))
    await waitFor(() => expect(screen.getByText('42%', { exact: true })).toBeVisible())
  },
}

/** The copy chip of an identifier says "Copy" on hover. */
export const SummaryIdentifierCopyTooltip: Story = {
  args: {
    field: numberField({ role: 'summary', variant: 'plain', format: 'identifier', prefix: '#' }),
    value: 104213,
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByRole('button', { name: '#104213' }))
    await waitFor(() => expect(screen.getByText('Copy', { exact: true })).toBeVisible())
  },
}

/* The states of an input that `ui` can give. */

export const InputInputEmpty: Story = {
  args: { field: numberField({ role: 'input', variant: 'input' }), value: null },
}

export const InputInputDisabled: Story = {
  args: { field: numberField({ role: 'input', variant: 'input' }), value: 1234.5, disabled: true },
}

export const InputInputAffixes: Story = {
  args: {
    field: numberField({ role: 'input', variant: 'input', prefix: 'approx.', suffix: 'sets' }),
    value: 1234,
  },
}

/** A typed value above `max` stays in the input with `allowOutOfRange`. */
export const InputInputOutOfRange: Story = {
  args: {
    field: numberField({ role: 'input', variant: 'input', max: 100, allowOutOfRange: true }),
    value: 50,
  },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox')
    await userEvent.clear(input)
    await userEvent.type(input, '250')
    await userEvent.tab()
    await waitFor(() => expect(input).toHaveValue('250'))
  },
}

export const InputSliderDisabled: Story = {
  args: {
    field: numberField({ role: 'input', variant: 'slider', min: 0, max: 2000 }),
    value: 1234,
    disabled: true,
  },
}

/** A slider with no `max` edits with the number input. */
export const InputSliderNoRange: Story = {
  args: { field: numberField({ role: 'input', variant: 'slider', min: 0 }), value: 1234 },
}

/** Money with no currency code edits as a plain number. */
export const InputCurrencyNoCode: Story = {
  args: {
    field: numberField({ role: 'input', variant: 'input', format: 'currency' }),
    value: 1200.5,
  },
}

/** A measurement with no unit edits as a plain number. */
export const InputUnitNoUnit: Story = {
  args: { field: numberField({ role: 'input', variant: 'input', format: 'unit' }), value: 2.4 },
}
