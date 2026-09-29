import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { Avatar, AvatarFallback } from '../components/ui/avatar.tsx'
import { Badge } from '../components/ui/badge.tsx'
import { Button } from '../components/ui/button.tsx'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '../components/ui/card.tsx'
import { Checkbox } from '../components/ui/checkbox.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown_menu.tsx'
import { Indicator } from '../components/ui/indicator.tsx'
import { SelectionBar } from '../components/ui/selection_bar.tsx'
import { Icon } from '../icons/registry.tsx'
import {
  Item,
  ItemActions,
  ItemChevron,
  ItemContent,
  ItemDescription,
  ItemLeading,
  ItemLink,
  ItemList,
  ItemListHeader,
  ItemMeta,
  ItemTitle,
  ItemTrailing,
} from '../components/ui/item_list.tsx'
import { Progress, ProgressIndicator, ProgressTrack } from '../components/ui/progress.tsx'
import { SparkAreaChart } from '../components/ui/spark_chart.tsx'
import { queues, throughputByHour, type Queue } from './screens/fixtures/job_queue.ts'
import { tickets } from './screens/fixtures/support_desk.ts'
import { DotsThreeVerticalIcon } from './story_icons.tsx'

const number = new Intl.NumberFormat('en-US')

const stateTone: Record<Queue['state'], 'success' | 'warning' | 'danger'> = {
  'running': 'success',
  'paused': 'warning',
  'rate-limited': 'warning',
  'no-workers': 'danger',
}

function initials(name: string): string {
  return name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function Person({ name }: { name: string }) {
  return (
    <Avatar>
      <AvatarFallback>{initials(name)}</AvatarFallback>
    </Avatar>
  )
}

const meta = {
  title: 'UI/Item List',
  component: ItemList,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof ItemList>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Queues on an index page (L1). A status dot, the name, the description, the
 * counts as meta, the throughput as a stacked pair. Each row opens its queue,
 * so each row has a chevron.
 */
export const Default: Story = {
  render: () => (
    <Card className="max-w-4xl">
      <CardContent>
        <ItemList>
          {queues.slice(0, 6).map((queue) => (
            <Item key={queue.name}>
              <ItemLeading className="w-4">
                <Indicator tone={stateTone[queue.state]} />
              </ItemLeading>
              <ItemContent>
                <ItemTitle>
                  <ItemLink href="#">{queue.name}</ItemLink>
                </ItemTitle>
                <ItemDescription>{queue.description ?? 'No description'}</ItemDescription>
                <ItemMeta>
                  <span>
                    Waiting <span className="text-foreground">{number.format(queue.waiting)}</span>
                  </span>
                  <span>
                    Failed <span className="text-foreground">{number.format(queue.failed)}</span>
                  </span>
                  <span>
                    Workers <span className="text-foreground">{queue.workers}</span>
                  </span>
                </ItemMeta>
              </ItemContent>
              <ItemTrailing>
                <span>{number.format(queue.throughputPerMinute)}/min</span>
                <span>
                  {queue.p95DurationMs === null
                    ? 'No runs'
                    : `p95 ${(queue.p95DurationMs / 1000).toFixed(1)}s`}
                </span>
              </ItemTrailing>
              <ItemChevron />
            </Item>
          ))}
        </ItemList>
      </CardContent>
    </Card>
  ),
}

/** A glance widget (L2): compact rows, a title on the tray, a link to the full list. */
export const Compact: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Who's out today</CardTitle>
        <CardAction>
          <Button variant="link" size="sm" className="h-auto p-0">
            Calendar
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ItemList density="compact">
          {[
            ['Priya Raghunathan', 'Vacation · back 2 Oct'],
            ['Friedrich-Wilhelm Hohenstein-Brandt', 'Sick leave · back tomorrow'],
            ['佐藤 健太', 'Public holiday (JP)'],
            ['Lucas', 'Parental leave · back 12 Jan'],
          ].map(([name = '', reason = '']) => (
            <Item key={name}>
              <ItemLeading>
                <Person name={name} />
              </ItemLeading>
              <ItemContent>
                <ItemTitle>{name}</ItemTitle>
              </ItemContent>
              <ItemTrailing>
                <span className="font-normal text-muted-foreground">{reason}</span>
              </ItemTrailing>
            </Item>
          ))}
        </ItemList>
      </CardContent>
    </Card>
  ),
}

/**
 * A related list on a record page (L3) and a ticket inbox row (L8). Each row
 * opens the ticket, and the menu in the row works on its own.
 */
export const RelatedList: Story = {
  render: () => (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>Open tickets</CardTitle>
        <CardAction>
          <Button variant="link" size="sm" className="h-auto p-0">
            View all
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ItemList>
          {tickets.slice(0, 3).map((ticket) => (
            <Item key={ticket.id}>
              <ItemLeading>
                <Person name="Rachel Okonkwo" />
              </ItemLeading>
              <ItemContent>
                <ItemTitle>
                  <ItemLink href="#">{ticket.subject}</ItemLink>
                </ItemTitle>
                <ItemDescription>
                  #{ticket.id} · {ticket.priority ?? 'No priority'} · {ticket.group ?? 'No group'}
                </ItemDescription>
              </ItemContent>
              <ItemTrailing>
                <Badge variant={ticket.slaBreached ? 'destructive' : 'outline'}>
                  {ticket.status}
                </Badge>
              </ItemTrailing>
              <ItemActions>
                <Button variant="ghost" size="icon-sm" aria-label="More actions">
                  <DotsThreeVerticalIcon />
                </Button>
              </ItemActions>
              <ItemChevron />
            </Item>
          ))}
        </ItemList>
      </CardContent>
    </Card>
  ),
}

/** Goals with a progress bar and a status (L6). */
export const Progressing: Story = {
  render: () => (
    <Card className="max-w-3xl">
      <CardContent>
        <ItemList>
          {(
            [
              [
                'Cut payroll close from 5 days to 2',
                'Oluwaseun Adeyemi-Clarke',
                78,
                'success',
                'On track',
              ],
              [
                'Launch the benefits portal in Brazil and Mexico',
                'Mateus Carvalho',
                41,
                'warning',
                'Progressing',
              ],
              [
                'Hire 12 engineers for the platform team',
                'Tomás Echeverría',
                17,
                'destructive',
                'Off track',
              ],
            ] as const
          ).map(([goal, owner, done, tone, status]) => (
            <Item key={goal}>
              <ItemContent>
                <ItemTitle>
                  <ItemLink href="#">{goal}</ItemLink>
                </ItemTitle>
                <ItemDescription>{owner}</ItemDescription>
              </ItemContent>
              <ItemTrailing className="flex-row items-center justify-between gap-3">
                <Progress value={done} className="w-24">
                  <ProgressTrack>
                    <ProgressIndicator />
                  </ProgressTrack>
                </Progress>
                <Badge variant={tone}>{status}</Badge>
              </ItemTrailing>
              <ItemChevron />
            </Item>
          ))}
        </ItemList>
      </CardContent>
    </Card>
  ),
}

/** Queue health with a trend at the end (L10). */
export const WithTrend: Story = {
  render: () => (
    <Card className="max-w-xl">
      <CardContent>
        <ItemList>
          {queues.slice(0, 4).map((queue) => (
            <Item key={queue.name}>
              <ItemContent>
                <ItemTitle>
                  <ItemLink href="#">{queue.name}</ItemLink>
                </ItemTitle>
                <ItemDescription>
                  {number.format(queue.failed)} failed · {number.format(queue.waiting)} waiting
                </ItemDescription>
              </ItemContent>
              <ItemTrailing>
                <SparkAreaChart
                  className="h-6 w-18"
                  data={throughputByHour}
                  index="hour"
                  categories={['failed']}
                  fill="none"
                />
              </ItemTrailing>
              <ItemChevron />
            </Item>
          ))}
        </ItemList>
      </CardContent>
    </Card>
  ),
}

const selectable = queues.slice(0, 6)

/**
 * Queues that can be selected. The header row on the tray holds the
 * select-all checkbox and the number of queues; while queues are selected,
 * the selection bar takes the place of the number.
 */
function SelectableQueues({ initial }: { initial: number }) {
  const [selected, setSelected] = React.useState<Set<string>>(
    () => new Set(selectable.slice(0, initial).map((queue) => queue.name))
  )
  const all = selected.size === selectable.length

  function toggle(name: string, checked: boolean) {
    const next = new Set(selected)
    if (checked) {
      next.add(name)
    } else {
      next.delete(name)
    }
    setSelected(next)
  }

  return (
    <Card className="max-w-4xl">
      <ItemListHeader>
        <Checkbox
          aria-label="Select all queues"
          checked={all}
          indeterminate={selected.size > 0 && !all}
          onCheckedChange={(checked) =>
            setSelected(checked ? new Set(selectable.map((queue) => queue.name)) : new Set())
          }
        />
        {selected.size === 0 ? (
          <span>Showing {selectable.length} queues</span>
        ) : (
          <SelectionBar aria-label="Actions for the selected queues">
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>
                {selected.size} selected
                <Icon name="caret-down" data-icon="inline-end" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-auto min-w-44">
                <DropdownMenuItem
                  onClick={() => setSelected(new Set(selectable.map((queue) => queue.name)))}
                >
                  Select all {selectable.length} queues
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSelected(new Set())}>
                  Clear selection
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" size="sm">
              Retry failed
            </Button>
            <Button variant="outline" size="sm">
              Pause
            </Button>
            <Button variant="destructive-outline" size="sm">
              Drain
            </Button>
          </SelectionBar>
        )}
      </ItemListHeader>
      <CardContent>
        <ItemList>
          {selectable.map((queue) => (
            <Item key={queue.name} data-state={selected.has(queue.name) ? 'selected' : undefined}>
              <ItemLeading>
                <Checkbox
                  aria-label={`Select ${queue.name}`}
                  checked={selected.has(queue.name)}
                  onCheckedChange={(checked) => toggle(queue.name, checked)}
                />
                <Indicator tone={stateTone[queue.state]} />
              </ItemLeading>
              <ItemContent>
                <ItemTitle>{queue.name}</ItemTitle>
                <ItemDescription>{queue.description ?? 'No description'}</ItemDescription>
              </ItemContent>
              <ItemTrailing>
                <span>{number.format(queue.failed)} failed</span>
                <span>{number.format(queue.waiting)} waiting</span>
              </ItemTrailing>
            </Item>
          ))}
        </ItemList>
      </CardContent>
    </Card>
  )
}

/** A list whose rows can be selected, with none selected. */
export const Selectable: Story = {
  render: () => <SelectableQueues initial={0} />,
}

/** Two queues selected: the header row is the selection bar. */
export const SelectableWithSelection: Story = {
  render: () => <SelectableQueues initial={2} />,
}
