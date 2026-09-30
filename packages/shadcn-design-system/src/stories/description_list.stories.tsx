import type { Meta, StoryObj } from '@storybook/react-vite'

import { Avatar, AvatarFallback } from '../components/ui/avatar.tsx'
import { Badge } from '../components/ui/badge.tsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.tsx'
import {
  DescriptionList,
  DescriptionListGroup,
  DescriptionListHint,
  DescriptionListItem,
  DescriptionListLabel,
  DescriptionListValue,
  DescriptionListValueDescription,
  DescriptionListValueMedia,
  DescriptionListValueTitle,
} from '../components/ui/description_list.tsx'
import { failedJob } from './screens/fixtures/job_queue.ts'
import { companyDetail, people } from './screens/fixtures/support_desk.ts'

const requester = people[0]
const noReply = people[2]

function formatValue(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null
  }
  if (Array.isArray(value)) {
    return value.length === 0 ? null : value.join(', ')
  }
  if (typeof value === 'object') {
    const money = value as { amount: number; currency: string }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: money.currency }).format(
      money.amount
    )
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
  }
  if (typeof value === 'number') {
    return value.toLocaleString('en-US')
  }
  return typeof value === 'string' ? value : null
}

function labelFor(key: string): string {
  const words = key.replace(/([A-Z])/g, ' $1').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

function JobDetails() {
  return (
    <DescriptionList>
      <DescriptionListItem>
        <DescriptionListLabel>State</DescriptionListLabel>
        <DescriptionListValue>
          <Badge variant="destructive">failed</Badge>
        </DescriptionListValue>
      </DescriptionListItem>
      <DescriptionListItem>
        <DescriptionListLabel>Queue</DescriptionListLabel>
        <DescriptionListValue>
          <a href="#" className="underline-offset-4 hover:underline">
            {failedJob.queue}
          </a>
        </DescriptionListValue>
      </DescriptionListItem>
      <DescriptionListItem>
        <DescriptionListLabel>Worker</DescriptionListLabel>
        <DescriptionListValue className="font-mono text-xs">
          {failedJob.worker}
        </DescriptionListValue>
      </DescriptionListItem>
      <DescriptionListItem>
        <DescriptionListLabel>
          Attempts
          <DescriptionListHint>Including the first run</DescriptionListHint>
        </DescriptionListLabel>
        <DescriptionListValue className="tabular-nums">
          {failedJob.attemptsMade} of {failedJob.attempts}
        </DescriptionListValue>
      </DescriptionListItem>
      <DescriptionListItem>
        <DescriptionListLabel>Parent job</DescriptionListLabel>
        <DescriptionListValue />
      </DescriptionListItem>
      <DescriptionListItem>
        <DescriptionListLabel>Failed reason</DescriptionListLabel>
        <DescriptionListValue>{failedJob.failedReason}</DescriptionListValue>
      </DescriptionListItem>
    </DescriptionList>
  )
}

const meta = {
  title: 'UI/Description List',
  component: DescriptionList,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof DescriptionList>

export default meta
type Story = StoryObj<typeof meta>

/**
 * The fields of a failed job. The values include a badge, a link, an empty
 * value and a long error text.
 */
export const Default: Story = {
  render: () => (
    <div className="max-w-2xl">
      <JobDetails />
    </div>
  ),
}

/** The same list in a narrow column, as in an aside. The label is above the value. */
export const Narrow: Story = {
  render: () => (
    <div className="w-72">
      <JobDetails />
    </div>
  ),
}

/**
 * Values of two lines: a person with an avatar, a name and an email, and a
 * company with its domain. The long email wraps, and the avatar stays beside
 * both lines.
 */
export const MediaValues: Story = {
  render: () => (
    <div className="flex max-w-2xl flex-col gap-6">
      {[false, true].map((narrow) => (
        <Card key={String(narrow)} className={narrow ? 'w-72' : undefined}>
          <CardHeader>
            <CardTitle>Requester</CardTitle>
          </CardHeader>
          <CardContent>
            <DescriptionList>
              <DescriptionListItem>
                <DescriptionListLabel>Name</DescriptionListLabel>
                <DescriptionListValue>
                  <DescriptionListValueMedia>
                    <Avatar size="sm">
                      <AvatarFallback>RO</AvatarFallback>
                    </Avatar>
                    <DescriptionListValueTitle render={<a href="#" />}>
                      {requester?.name}
                    </DescriptionListValueTitle>
                    <DescriptionListValueDescription>
                      {requester?.email}
                    </DescriptionListValueDescription>
                  </DescriptionListValueMedia>
                </DescriptionListValue>
              </DescriptionListItem>
              <DescriptionListItem>
                <DescriptionListLabel>Organization</DescriptionListLabel>
                <DescriptionListValue>
                  <DescriptionListValueTitle render={<a href="#" />}>
                    {companyDetail.name}
                  </DescriptionListValueTitle>
                  <DescriptionListValueDescription>
                    {companyDetail.domain}
                  </DescriptionListValueDescription>
                </DescriptionListValue>
              </DescriptionListItem>
              <DescriptionListItem>
                <DescriptionListLabel>Phone</DescriptionListLabel>
                <DescriptionListValue>{requester?.phone}</DescriptionListValue>
              </DescriptionListItem>
            </DescriptionList>
          </CardContent>
        </Card>
      ))}
    </div>
  ),
}

/** Fields that sit side by side, and a field of long text that always stacks. */
export const GroupsAndLongText: Story = {
  render: () => (
    <div className="max-w-2xl">
      <DescriptionList>
        <DescriptionListGroup>
          <DescriptionListItem>
            <DescriptionListLabel>Name</DescriptionListLabel>
            <DescriptionListValue>{requester?.name}</DescriptionListValue>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListLabel>Title</DescriptionListLabel>
            <DescriptionListValue>{requester?.title}</DescriptionListValue>
          </DescriptionListItem>
        </DescriptionListGroup>
        <DescriptionListGroup>
          <DescriptionListItem>
            <DescriptionListLabel>Email</DescriptionListLabel>
            <DescriptionListValue>{noReply?.email}</DescriptionListValue>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListLabel>Phone</DescriptionListLabel>
            <DescriptionListValue>{noReply?.phone}</DescriptionListValue>
          </DescriptionListItem>
        </DescriptionListGroup>
        <DescriptionListItem>
          <DescriptionListLabel>Locale</DescriptionListLabel>
          <DescriptionListValue>{requester?.locale}</DescriptionListValue>
        </DescriptionListItem>
        <DescriptionListItem stacked>
          <DescriptionListLabel>Health reason</DescriptionListLabel>
          <DescriptionListValue>{companyDetail.healthReason}</DescriptionListValue>
        </DescriptionListItem>
      </DescriptionList>
    </div>
  ),
}

/** A company with 40 fields in a panel. Many of them are empty. */
export const ManyFields: Story = {
  render: () => (
    <div className="max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>{companyDetail.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <DescriptionList>
            {Object.entries(companyDetail).map(([key, value]) => (
              <DescriptionListItem key={key}>
                <DescriptionListLabel>{labelFor(key)}</DescriptionListLabel>
                <DescriptionListValue>{formatValue(value)}</DescriptionListValue>
              </DescriptionListItem>
            ))}
          </DescriptionList>
        </CardContent>
      </Card>
    </div>
  ),
}
