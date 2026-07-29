/*
 * @backlit/calendar
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { describe, expect, test } from 'vitest'

import type { CalendarNode } from '../src/types.ts'
import { dayOf, overflowOf, toEvents, toWeeks } from '../src/client/month.ts'

/**
 * A calendar node over the given events, with every role filled so the tests can
 * reach any of them.
 */
function nodeWith(
  data: Record<string, unknown>[],
  range = { start: '2026-07-01T00:00:00.000Z', end: '2026-07-31T23:59:59.000Z' },
  timeZone?: string
): CalendarNode {
  return {
    kind: 'calendar',
    meta: {
      title: { kind: 'text', key: 'summary', label: 'Booking' },
      start: { kind: 'date', key: 'startsAt', label: 'Starts' },
      end: { kind: 'date', key: 'endsAt', label: 'Ends' },
      allDay: { kind: 'boolean', key: 'allDay', label: 'All day' },
      status: {
        kind: 'enum',
        key: 'status',
        label: 'Status',
        options: [
          { value: 'confirmed', label: 'Confirmed', tone: 'success' },
          { value: 'cancelled', label: 'Cancelled', tone: 'danger' },
        ],
      },
      range,
      ...(timeZone !== undefined && { timeZone }),
    },
    data,
  }
}

describe('dayOf', () => {
  test('answers in the zone it was given, not the one the test runs in', () => {
    // The same instant, late at night in Berlin and already tomorrow in Tokyo.
    expect(dayOf('2026-07-01T22:30:00.000Z', 'Europe/Berlin')).toBe('2026-07-02')
    expect(dayOf('2026-07-01T22:30:00.000Z', 'Asia/Tokyo')).toBe('2026-07-02')
    expect(dayOf('2026-07-01T22:30:00.000Z', 'America/New_York')).toBe('2026-07-01')
  })

  test('gives back nothing for a value it cannot read', () => {
    expect(dayOf('not a date', 'UTC')).toBeUndefined()
    expect(dayOf(undefined, 'UTC')).toBeUndefined()
    expect(dayOf(42, 'UTC')).toBeUndefined()
  })
})

describe('toEvents', () => {
  test('reads every value under the key of the field for its role', () => {
    const [event] = toEvents(
      nodeWith([
        {
          summary: 'Kickoff',
          startsAt: '2026-07-02T09:00:00.000Z',
          endsAt: '2026-07-02T10:00:00.000Z',
          allDay: false,
          status: 'confirmed',
        },
      ])
    )

    expect(event).toMatchObject({ title: 'Kickoff', from: '2026-07-02', to: '2026-07-02' })
    expect(event?.tone).toBe('success')
    expect(event?.time).toBeDefined()
  })

  test('leaves the time off an event that fills its days', () => {
    const [event] = toEvents(
      nodeWith([
        {
          summary: 'Summit',
          startsAt: '2026-07-13T00:00:00.000Z',
          endsAt: '2026-07-15T23:59:00.000Z',
          allDay: true,
        },
      ])
    )

    expect(event?.allDay).toBe(true)
    expect(event?.time).toBeUndefined()
    expect(event).toMatchObject({ from: '2026-07-13', to: '2026-07-15' })
  })

  test('drops an event with no day to put it on', () => {
    const events = toEvents(
      nodeWith([{ summary: 'Fine', startsAt: '2026-07-02T09:00:00.000Z' }, { summary: 'Broken' }])
    )

    expect(events).toHaveLength(1)
    expect(events[0]?.title).toBe('Fine')
  })

  test('covers at least the day it starts on, whatever the end says', () => {
    const [event] = toEvents(
      nodeWith([
        {
          summary: 'Backwards',
          startsAt: '2026-07-10T09:00:00.000Z',
          endsAt: '2026-07-02T09:00:00.000Z',
        },
      ])
    )

    expect(event).toMatchObject({ from: '2026-07-10', to: '2026-07-10' })
  })
})

describe('toWeeks', () => {
  test('runs in whole weeks, so a month shows the tail of the one before', () => {
    const node = nodeWith([])
    const weeks = toWeeks(node, [])

    const days = weeks.flatMap((week) => week.days)

    expect(weeks.length).toBeGreaterThanOrEqual(5)
    expect(days.length % 7).toBe(0)
    // July 2026 opens midweek, so the grid reaches back into June and runs on
    // past the end of the month.
    expect(days[0]! < '2026-07-01').toBe(true)
    expect(days.at(-1)! >= '2026-07-31').toBe(true)
  })

  test('places an event across the days it covers, as one bar', () => {
    const node = nodeWith([
      {
        summary: 'Summit',
        startsAt: '2026-07-13T00:00:00.000Z',
        endsAt: '2026-07-15T23:00:00.000Z',
        allDay: true,
      },
    ])

    const placements = toWeeks(node, toEvents(node)).flatMap((week) => week.placements)

    expect(placements).toHaveLength(1)
    expect(placements[0]?.span).toBe(3)
  })

  test('splits an event that crosses a week, one bar per row', () => {
    const node = nodeWith([
      {
        summary: 'Migration',
        startsAt: '2026-07-17T00:00:00.000Z',
        endsAt: '2026-07-21T23:00:00.000Z',
        allDay: true,
      },
    ])

    const weeks = toWeeks(node, toEvents(node))
    const placed = weeks.filter((week) => week.placements.length > 0)

    expect(placed).toHaveLength(2)
    expect(placed.reduce((total, week) => total + week.placements[0]!.span, 0)).toBe(5)
  })

  test('puts overlapping events on their own lanes', () => {
    const node = nodeWith([
      { summary: 'One', startsAt: '2026-07-02T09:00:00.000Z' },
      { summary: 'Two', startsAt: '2026-07-02T10:00:00.000Z' },
      { summary: 'Three', startsAt: '2026-07-02T11:00:00.000Z' },
    ])

    const placements = toWeeks(node, toEvents(node)).flatMap((week) => week.placements)

    expect(placements.map((placement) => placement.lane).sort()).toEqual([0, 1, 2])
  })

  test('reuses a lane once the days it held are behind it', () => {
    const node = nodeWith([
      { summary: 'Monday', startsAt: '2026-07-06T09:00:00.000Z' },
      { summary: 'Friday', startsAt: '2026-07-10T09:00:00.000Z' },
    ])

    const placements = toWeeks(node, toEvents(node)).flatMap((week) => week.placements)

    expect(placements.every((placement) => placement.lane === 0)).toBe(true)
  })

  test('gives back nothing when the range makes no sense', () => {
    const node = nodeWith([], {
      start: '2026-07-31T00:00:00.000Z',
      end: '2026-07-01T00:00:00.000Z',
    })

    expect(toWeeks(node, [])).toEqual([])
  })
})

describe('overflowOf', () => {
  test('counts what a day holds beyond the lanes it shows', () => {
    const node = nodeWith(
      Array.from({ length: 5 }, (_, index) => ({
        summary: `Booking ${index}`,
        startsAt: '2026-07-02T09:00:00.000Z',
      }))
    )

    const weeks = toWeeks(node, toEvents(node))
    const week = weeks.find((candidate) => candidate.days.includes('2026-07-02'))!
    const counts = overflowOf(week)

    expect(counts[week.days.indexOf('2026-07-02')]).toBe(2)
  })

  test('counts nothing for a day inside its lanes', () => {
    const node = nodeWith([{ summary: 'Only one', startsAt: '2026-07-02T09:00:00.000Z' }])
    const weeks = toWeeks(node, toEvents(node))
    const week = weeks.find((candidate) => candidate.days.includes('2026-07-02'))!

    expect(overflowOf(week).every((count) => count === 0)).toBe(true)
  })
})
