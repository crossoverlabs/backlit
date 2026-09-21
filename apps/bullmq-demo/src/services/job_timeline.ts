import type { JobEvent } from './store.ts'

export const timelineEvents = [
  { value: 'added', label: 'Queued', tone: 'neutral' },
  { value: 'waiting', label: 'Waiting', tone: 'neutral' },
  { value: 'requeued', label: 'Queued again', tone: 'info' },
  { value: 'active', label: 'Picked for processing', tone: 'info' },
  { value: 'delayed', label: 'Delayed', tone: 'warning' },
  { value: 'completed', label: 'Completed', tone: 'success' },
  { value: 'failed', label: 'Failed', tone: 'danger' },
  { value: 'stalled', label: 'Stalled', tone: 'warning' },
  { value: 'removed', label: 'Removed', tone: 'neutral' },
  { value: 'waiting-children', label: 'Waiting for children', tone: 'neutral' },
  { value: 'retries-exhausted', label: 'Attempts exhausted', tone: 'danger' },
  { value: 'duplicated', label: 'Duplicate job rejected', tone: 'warning' },
  { value: 'deduplicated', label: 'Duplicate job rejected', tone: 'warning' },
] as const

export function jobTimeline(events: JobEvent[], current: { state: string; attempts: number }) {
  const latest = events.findLast((event) => event.type === 'completed' || event.type === 'failed')
  return events.flatMap((event) => {
    // Progress is stored, but is already shown in the job summary.
    if (!timelineEvents.some((option) => option.value === event.type)) return []
    const type =
      event.type === 'waiting' &&
      ['active', 'failed', 'completed'].includes(String(event.payload.prev))
        ? 'requeued'
        : event.type
    const attempts =
      event.type === 'retries-exhausted'
        ? Number(event.payload.attemptsMade)
        : event === latest && current.state === event.type
          ? current.attempts
          : undefined
    const due = Number(event.payload.delay)
    return [
      {
        eventId: event.eventId,
        time: event.created,
        type,
        detail: event.detail,
        attempts:
          attempts !== undefined && Number.isInteger(attempts) && attempts > 0
            ? `${attempts} ${attempts === 1 ? 'attempt' : 'attempts'}`
            : '',
        due: event.type === 'delayed' && Number.isFinite(due) && due > 0 ? due : null,
      },
    ]
  })
}
