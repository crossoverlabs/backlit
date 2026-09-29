import type { Meta, StoryObj } from '@storybook/react-vite'

import { Badge } from '../components/ui/badge.tsx'
import { Button } from '../components/ui/button.tsx'
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
  PageHeaderIcon,
  PageHeaderTitle,
} from '../components/ui/page_header.tsx'
import { tickets } from './screens/fixtures/support_desk.ts'
import { queues } from './screens/fixtures/job_queue.ts'
import {
  ArrowClockwiseIcon,
  DotsThreeVerticalIcon,
  FolderIcon,
  PlusIcon,
  UsersIcon,
} from './story_icons.tsx'

const longTicket = tickets[1]
const longQueue = queues[2]

const meta = {
  title: 'UI/Page Header',
  component: PageHeader,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

/** An index page: an icon, a title, a description and one primary action. */
export const Default: Story = {
  render: () => (
    <PageHeader>
      <PageHeaderHeading>
        <PageHeaderIcon>
          <UsersIcon />
        </PageHeaderIcon>
        <PageHeaderTitle>Tickets</PageHeaderTitle>
      </PageHeaderHeading>
      <PageHeaderDescription>
        Every conversation with a customer, across email, chat and the web form.
      </PageHeaderDescription>
      <PageHeaderActions>
        <Button>
          <PlusIcon data-icon="inline-start" />
          New ticket
        </Button>
      </PageHeaderActions>
    </PageHeader>
  ),
}

/** Only a title. A settings page or a page that a host wrote often has no more. */
export const TitleOnly: Story = {
  render: () => (
    <PageHeader>
      <PageHeaderHeading>
        <PageHeaderTitle>Sender</PageHeaderTitle>
      </PageHeaderHeading>
    </PageHeader>
  ),
}

/**
 * A record page with a long title. The title wraps, and the icon and the
 * badges stay on its first line. The actions stay at the end of the first
 * line.
 */
export const RecordWithBadges: Story = {
  render: () => (
    <PageHeader>
      <PageHeaderHeading>
        <PageHeaderTitle>{longTicket?.subject}</PageHeaderTitle>
        <Badge variant="warning">Refund requested</Badge>
        <Badge variant="outline">High</Badge>
      </PageHeaderHeading>
      <PageHeaderDescription>
        #48219 · Rachel Okonkwo, Northwind Traders · opened 11 hours ago
      </PageHeaderDescription>
      <PageHeaderActions>
        <Button variant="outline">Assign</Button>
        <Button>Reply</Button>
        <Button variant="outline" size="icon" aria-label="More actions">
          <DotsThreeVerticalIcon />
        </Button>
      </PageHeaderActions>
    </PageHeader>
  ),
}

/**
 * A title with no spaces, such as a queue name, and several actions. The
 * title breaks inside the word instead of pushing the actions out.
 */
export const LongUnbrokenTitle: Story = {
  render: () => (
    <PageHeader>
      <PageHeaderHeading>
        <PageHeaderIcon>
          <FolderIcon />
        </PageHeaderIcon>
        <PageHeaderTitle>{longQueue?.name}</PageHeaderTitle>
        <Badge variant="warning">Rate limited</Badge>
      </PageHeaderHeading>
      <PageHeaderActions>
        <Button variant="outline">
          <ArrowClockwiseIcon data-icon="inline-start" />
          Retry failed
        </Button>
        <Button variant="outline">Pause</Button>
      </PageHeaderActions>
    </PageHeader>
  ),
}

/** A narrow header. The actions go below the description. */
export const Narrow: Story = {
  render: () => (
    <div className="w-80">
      <PageHeader>
        <PageHeaderHeading>
          <PageHeaderIcon>
            <UsersIcon />
          </PageHeaderIcon>
          <PageHeaderTitle>Tickets</PageHeaderTitle>
        </PageHeaderHeading>
        <PageHeaderDescription>
          Every conversation with a customer, across email, chat and the web form.
        </PageHeaderDescription>
        <PageHeaderActions>
          <Button>
            <PlusIcon data-icon="inline-start" />
            New ticket
          </Button>
        </PageHeaderActions>
      </PageHeader>
    </div>
  ),
}
