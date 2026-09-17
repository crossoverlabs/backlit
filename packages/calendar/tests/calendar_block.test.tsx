/*
 * @backlit/calendar
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { BacklitApp, BacklitNode } from '@backlit/ui'
import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { TextField } from '@backlit/contract'
import type {
  FieldPrimitiveProps,
  FieldPrimitiveRegistry,
  FieldRolePrimitiveMap,
  LinkComponent,
  NavigateFunction,
  SearchParamsAdapter,
} from '@backlit/ui/types'

import calendarExtension from '../src/client/main.ts'
import type { CalendarNode } from '../src/types.ts'

interface SummaryRoleVariants {
  text: 'compact'
}

declare module '@backlit/contract' {
  interface FieldRoleRegistry {
    summary: SummaryRoleVariants
  }
}

/** A compact calendar title supplied by a summary role. */
function TextSummary({ value }: FieldPrimitiveProps<TextField>): React.ReactNode {
  return <strong>{String(value).toUpperCase()}</strong>
}

const summaryPrimitives = {
  textSummary: TextSummary,
} satisfies FieldRolePrimitiveMap<'summary'>

/** A link that navigates nowhere, which is all a calendar needs of one. */
const link: LinkComponent = ({ resource, view, args, mode, search, children, ...rest }) => (
  <span {...rest}>{children}</span>
)

/** Nor does a calendar ever ask to be sent somewhere; the provider requires one all the same. */
const navigate: NavigateFunction = () => {}

/** The calendar does not read or write search parameters. */
const searchParams: SearchParamsAdapter = {
  useRead: () => ({}),
  write: () => {},
}

/**
 * Renders a node through the registry rather than by calling the component, so
 * the test covers the same lookup a real page does — the extension registers a
 * kind, and the renderer finds it by that kind alone.
 *
 * It goes in through `BacklitApp`, which is how an application installs an
 * extension. Nothing here fetches, so the transport it builds is never used.
 */
function renderNode(
  node: CalendarNode,
  primitives?: FieldPrimitiveRegistry
): ReturnType<typeof render> {
  return render(
    <BacklitApp
      baseUrl="/api"
      link={link}
      navigate={navigate}
      searchParams={searchParams}
      extensions={[calendarExtension]}
      {...(primitives && { primitives })}
    >
      <BacklitNode node={node} />
    </BacklitApp>
  )
}

function nodeWith(data: Record<string, unknown>[]): CalendarNode {
  return {
    kind: 'calendar',
    title: { kind: 'text', name: 'summary', label: 'Booking' },
    start: { kind: 'date', name: 'startsAt', label: 'Starts' },
    end: { kind: 'date', name: 'endsAt', label: 'Ends' },
    allDay: { kind: 'boolean', name: 'allDay', label: 'All day' },
    status: {
      kind: 'enum',
      name: 'status',
      label: 'Status',
      options: [{ value: 'cancelled', label: 'Cancelled', tone: 'danger' }],
    },
    range: { start: '2026-07-01T00:00:00.000Z', end: '2026-07-31T23:59:59.000Z' },
    timeZone: 'UTC',
    data,
  }
}

describe('CalendarBlock', () => {
  test('is reached by kind, from the registry the extension filled', () => {
    renderNode(nodeWith([{ summary: 'Kickoff', startsAt: '2026-07-02T09:00:00.000Z' }]))

    // Reaching this means the augmentation, the registration and the lookup all
    // held: nothing here names the component.
    expect(screen.getByText('Kickoff')).toBeInTheDocument()
  })

  test('renders the title through the role selected for its field', () => {
    renderNode(
      {
        ...nodeWith([{ summary: 'Kickoff', startsAt: '2026-07-02T09:00:00.000Z' }]),
        title: {
          kind: 'text',
          name: 'summary',
          label: 'Booking',
          summaryVariant: 'compact',
        },
        roles: { summary: 'summary' },
      },
      summaryPrimitives
    )

    expect(screen.getByText('KICKOFF').tagName).toBe('STRONG')
  })

  test('draws every day of the window, and the days either side of it', () => {
    renderNode(nodeWith([]))

    // The 31st falls only in July here, so it stands for the window itself.
    expect(screen.getByText('31')).toBeInTheDocument()

    // The grid runs in whole weeks, so it reaches back into June and on into
    // August. Those numbers therefore appear twice, once in each month — which
    // is the tail being drawn rather than anything drawn twice.
    expect(screen.getAllByText('1')).toHaveLength(2)
    expect(screen.getAllByText('29')).toHaveLength(2)
  })

  test('says so when the window holds nothing', () => {
    renderNode(nodeWith([]))

    expect(screen.getByText('No events in this period.')).toBeInTheDocument()
  })

  test('draws a multi-day event as one bar across its days', () => {
    const { container } = renderNode(
      nodeWith([
        {
          summary: 'Summit',
          startsAt: '2026-07-13T00:00:00.000Z',
          endsAt: '2026-07-15T12:00:00.000Z',
          allDay: true,
        },
      ])
    )

    // Only an event bar spans columns, so the span is what picks it out. Which
    // column it opens in is not asserted: that follows from where the reader's
    // week begins, which is theirs to decide and not this node's.
    const bar = container.querySelector<HTMLElement>('div[style*="span"]')

    expect(bar?.textContent).toContain('Summit')
    expect(bar?.style.gridColumn).toMatch(/span 3$/)
  })

  test('shows the time on a timed event and not on one filling its days', () => {
    renderNode(
      nodeWith([
        { summary: 'Standup', startsAt: '2026-07-02T09:00:00.000Z', allDay: false },
        { summary: 'Summit', startsAt: '2026-07-06T00:00:00.000Z', allDay: true },
      ])
    )

    expect(screen.getByText(/9:00/)).toBeInTheDocument()
    expect(screen.queryByText(/12:00/)).not.toBeInTheDocument()
  })

  test('colours a bar from the meaning its status option carries', () => {
    const { container } = renderNode(
      nodeWith([{ summary: 'Dropped', startsAt: '2026-07-02T09:00:00.000Z', status: 'cancelled' }])
    )

    const bar = container.querySelector<HTMLElement>('div[style*="span"]')

    // The node never carried a colour; the option carried a meaning and the
    // component chose from it.
    expect(bar?.textContent).toContain('Dropped')
    expect(bar?.className).toContain('destructive')
  })
})
