/*
 * @backlit/calendar
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { fields } from '@backlit/sdk'
import { TO_NODE } from '@backlit/sdk/symbols'
import type { Defect } from '@backlit/sdk/types'
import { describe, expect, test } from 'vitest'

import { calendar } from '../src/server/calendar_builder.ts'

const STATUSES = [
  { value: 'confirmed', label: 'Confirmed', tone: 'success' as const },
  { value: 'cancelled', label: 'Cancelled', tone: 'danger' as const },
]

function bookings() {
  return calendar(fields.text('summary').useLabel('Booking'), fields.date('startsAt'))
}

describe('CalendarBuilder', () => {
  test('carries each role as the field that fills it', () => {
    const node = bookings()
      .useEnd(fields.date('endsAt'))
      .useAllDay(fields.boolean('allDay'))
      .useStatus(fields.enum('status', STATUSES))
      .setRange('2026-07-01T00:00:00.000Z', '2026-07-31T23:59:59.000Z')
      [TO_NODE]()

    expect(node.kind).toBe('calendar')
    expect(node.meta.title).toEqual({ kind: 'text', key: 'summary', label: 'Booking' })
    expect(node.meta.start.kind).toBe('date')
    expect(node.meta.end?.key).toBe('endsAt')
    expect(node.meta.allDay?.key).toBe('allDay')
    expect(node.meta.status?.options).toHaveLength(2)
  })

  test('leaves a role off entirely when it was never set', () => {
    const node = bookings()[TO_NODE]()

    expect(node.meta).not.toHaveProperty('end')
    expect(node.meta).not.toHaveProperty('allDay')
    expect(node.meta).not.toHaveProperty('status')
    expect(node.meta).not.toHaveProperty('timeZone')
  })

  test('converts every value against the field that describes it', () => {
    // Dates arrive from an adapter however that adapter holds them; what leaves
    // is always an ISO string, because that is what the kind means on the wire.
    const node = bookings()
      .useEnd(fields.date('endsAt'))
      .withData([{ summary: 'Kickoff', startsAt: new Date('2026-07-02T09:00:00Z'), endsAt: 0 }])
      [TO_NODE]()

    expect(node.data[0]).toEqual({
      summary: 'Kickoff',
      startsAt: '2026-07-02T09:00:00.000Z',
      endsAt: '1970-01-01T00:00:00.000Z',
    })
  })

  test('report a value that will not convert and keep drawing', () => {
    const defects: Defect[] = []

    const node = bookings()
      .onDefect((defect) => defects.push(defect))
      .withData([
        { summary: 'Kickoff', startsAt: '2026-07-02T09:00:00Z' },
        { summary: 'Broken', startsAt: 'not a date' },
      ])
      [TO_NODE]()

    expect(node.data).toHaveLength(2)
    expect(node.data[1]).toEqual({ summary: 'Broken' })
    expect(defects).toHaveLength(1)
    expect(defects[0]).toMatchObject({ rowIndex: 1, key: 'startsAt', kind: 'date' })
  })

  test('takes the range it was given, in either form', () => {
    const fromDates = bookings()
      .setRange(new Date('2026-07-01T00:00:00Z'), new Date('2026-07-31T00:00:00Z'))
      [TO_NODE]()

    expect(fromDates.meta.range).toEqual({
      start: '2026-07-01T00:00:00.000Z',
      end: '2026-07-31T00:00:00.000Z',
    })
  })

  test('works the range out from the events when it was not given', () => {
    const node = bookings()
      .useEnd(fields.date('endsAt'))
      .withData([
        { summary: 'Middle', startsAt: '2026-07-10T09:00:00Z', endsAt: '2026-07-10T10:00:00Z' },
        { summary: 'First', startsAt: '2026-07-02T09:00:00Z', endsAt: '2026-07-02T10:00:00Z' },
        { summary: 'Last', startsAt: '2026-07-20T09:00:00Z', endsAt: '2026-07-24T10:00:00Z' },
      ])
      [TO_NODE]()

    expect(node.meta.range).toEqual({
      start: '2026-07-02T09:00:00.000Z',
      end: '2026-07-24T10:00:00.000Z',
    })
  })

  test('falls back to a window over today when nothing has a usable date', () => {
    const node = bookings()[TO_NODE]()

    expect(node.meta.range.start).toBe(node.meta.range.end)
    expect(Number.isNaN(new Date(node.meta.range.start).getTime())).toBe(false)
  })

  test('carries the zone the days are counted on', () => {
    const node = bookings().useTimeZone('Europe/Berlin')[TO_NODE]()

    expect(node.meta.timeZone).toBe('Europe/Berlin')
  })
})
