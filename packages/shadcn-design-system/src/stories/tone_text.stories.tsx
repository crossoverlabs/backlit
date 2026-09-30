import type { Meta, StoryObj } from '@storybook/react-vite'

import { ToneText } from '../components/ui/tone_text.tsx'

const meta = {
  title: 'UI/Tone Text',
  component: ToneText,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    tone: 'danger',
    children: '−1,204.50',
  },
} satisfies Meta<typeof ToneText>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Each tone the protocol names, in the colour of its token. */
export const Tones: Story = {
  render: () => (
    <div className="flex flex-col gap-2 text-sm tabular-nums">
      <ToneText tone="neutral">0.00</ToneText>
      <ToneText tone="info">Scheduled</ToneText>
      <ToneText tone="success">+12.4%</ToneText>
      <ToneText tone="warning">82% of the limit</ToneText>
      <ToneText tone="danger">−1,204.50</ToneText>
    </div>
  ),
}
