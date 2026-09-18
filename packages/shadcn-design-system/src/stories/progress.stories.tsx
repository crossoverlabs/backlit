import type { Meta, StoryObj } from '@storybook/react-vite'

import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from '../components/ui/progress.tsx'

const meta = {
  title: 'UI/Progress',
  component: Progress,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Progress>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { 'value': 40, 'aria-label': 'Upload' },
  render: (args) => <Progress {...args} className="w-80" />,
}

/** The task is in progress and its length is not known. */
export const Indeterminate: Story = {
  args: { 'value': null, 'aria-label': 'Loading' },
  render: (args) => <Progress {...args} className="w-80" />,
}

/** A thin bar for the top edge of a region that loads new content. */
export const Thin: Story = {
  args: { 'value': null, 'aria-label': 'Loading' },
  render: (args) => (
    <Progress {...args} className="w-80">
      <ProgressTrack className="h-0.5 rounded-none bg-transparent">
        <ProgressIndicator />
      </ProgressTrack>
    </Progress>
  ),
}

export const WithLabelAndValue: Story = {
  args: { value: 64 },
  render: (args) => (
    <Progress {...args} className="w-80">
      <div className="flex items-center justify-between">
        <ProgressLabel>Import</ProgressLabel>
        <ProgressValue />
      </div>
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
    </Progress>
  ),
}
