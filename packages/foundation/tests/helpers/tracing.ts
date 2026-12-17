/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { getActiveTest } from '@japa/runner'

import { tracingChannels } from '../../src/main.ts'
import type { HttpHandleTracingData } from '../../src/types.ts'

/**
 * One event of the tracing channel, with a copy of its data at the time of
 * the event.
 */
export type TraceEvent = {
  event: 'start' | 'end' | 'asyncStart' | 'asyncEnd' | 'error'
  data: HttpHandleTracingData
}

/**
 * Subscribes to the tracing channel `backlit.foundation.http.handle`, as a
 * monitoring tool does, and keeps each event in a list. The test removes the
 * subscription in its cleanup.
 */
export function recordTraces(): TraceEvent[] {
  const events: TraceEvent[] = []
  const record = (event: TraceEvent['event']) => (data: HttpHandleTracingData) => {
    events.push({ event, data: { ...data } })
  }
  const subscribers = {
    start: record('start'),
    end: record('end'),
    asyncStart: record('asyncStart'),
    asyncEnd: record('asyncEnd'),
    error: record('error'),
  }
  tracingChannels.httpHandle.subscribe(subscribers)
  getActiveTest()?.cleanup(() => {
    tracingChannels.httpHandle.unsubscribe(subscribers)
  })
  return events
}

/**
 * The names of the events, in their order.
 */
export function eventNames(events: TraceEvent[]): TraceEvent['event'][] {
  return events.map((event) => event.event)
}
