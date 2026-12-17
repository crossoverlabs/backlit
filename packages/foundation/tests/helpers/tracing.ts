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
 * A trace event with a snapshot of its data.
 */
export type TraceEvent = {
  event: 'start' | 'end' | 'asyncStart' | 'asyncEnd' | 'error'
  data: HttpHandleTracingData
}

/**
 * Record events from `backlit.foundation.http.handle` in order.
 * Unsubscribe when the current test finishes.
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
 * Return event names in the order they arrived.
 */
export function eventNames(events: TraceEvent[]): TraceEvent['event'][] {
  return events.map((event) => event.event)
}
