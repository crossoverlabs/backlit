import type { Meta, StoryObj } from '@storybook/react-vite'

import { Badge } from '../components/ui/badge.tsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.tsx'
import {
  DescriptionList,
  DescriptionListItem,
  DescriptionListLabel,
  DescriptionListValue,
} from '../components/ui/description_list.tsx'
import { ErrorView } from '../components/ui/error_view.tsx'
import {
  failedJob,
  fanOutError,
  longChainError,
  signatureError,
  timeoutError,
} from './screens/fixtures/job_queue.ts'

const meta = {
  title: 'UI/Error View',
  component: ErrorView,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof ErrorView>

export default meta
type Story = StoryObj<typeof meta>

/** One error with no cause, in a panel. The panel gives the surface. */
export const InAPanel: Story = {
  args: { error: signatureError },
  render: (args) => (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>Last error</CardTitle>
      </CardHeader>
      <CardContent>
        <ErrorView {...args} />
      </CardContent>
    </Card>
  ),
}

/**
 * An error with two causes, as a value in the facts of a job. The stack
 * shows 8 lines; the causes show their name and message only.
 */
export const WithCauses: Story = {
  args: { error: timeoutError },
  render: (args) => (
    <Card className="max-w-3xl">
      <CardContent>
        <DescriptionList>
          <DescriptionListItem>
            <DescriptionListLabel>State</DescriptionListLabel>
            <DescriptionListValue>
              <Badge variant="destructive">Failed</Badge>
            </DescriptionListValue>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListLabel>Attempts</DescriptionListLabel>
            <DescriptionListValue className="tabular-nums">
              {failedJob.attemptsMade} of {failedJob.attempts}
            </DescriptionListValue>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListLabel>Error</DescriptionListLabel>
            <DescriptionListValue>
              <ErrorView {...args} />
            </DescriptionListValue>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListLabel>Worker</DescriptionListLabel>
            <DescriptionListValue className="font-mono text-xs">
              {failedJob.worker}
            </DescriptionListValue>
          </DescriptionListItem>
        </DescriptionList>
      </CardContent>
    </Card>
  ),
}

/**
 * A group of 13 errors, directly on the page. Error 3 is a group of its own,
 * and the cause of error 3.2 is error 1 again. The view shows 10 errors.
 */
export const Group: Story = {
  args: { error: fanOutError },
  render: (args) => (
    <div className="max-w-3xl">
      <ErrorView {...args} />
    </div>
  ),
}

/** A chain of eight causes. The view shows five and counts the rest. */
export const LongChain: Story = {
  args: { error: longChainError },
  render: (args) => (
    <div className="max-w-3xl">
      <ErrorView {...args} />
    </div>
  ),
}
