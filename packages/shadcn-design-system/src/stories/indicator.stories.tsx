import type { Meta, StoryObj } from '@storybook/react-vite'

import { Indicator, IndicatorText, INDICATOR_HUES } from '../components/ui/indicator.tsx'

const meta = {
  title: 'UI/Indicator',
  component: Indicator,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Indicator>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {},
}

/** The mark sits before the value it tells apart, in an `IndicatorText`. */
export const BesideAValue: Story = {
  render: () => <IndicatorText hue={3}>Billing</IndicatorText>,
}

/** Each tone draws with the theme's token for it. */
export const Tones: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {(['neutral', 'info', 'success', 'warning', 'danger'] as const).map((tone) => (
        <IndicatorText key={tone} tone={tone}>
          {tone}
        </IndicatorText>
      ))}
    </div>
  ),
}

/** The ten hues of the indicator palette, by index. */
export const Hues: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {Array.from({ length: INDICATOR_HUES }, (_, index) => (
        <Indicator key={index} hue={index + 1} />
      ))}
    </div>
  ),
}

/** A colour the record stores is drawn as it is. */
export const WithColor: Story = {
  render: () => <IndicatorText color="#d73a4a">Bugs</IndicatorText>,
}
