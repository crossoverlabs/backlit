import type { Job, Queue } from 'bullmq'

export const jobSegments = [
  { value: 'failed', label: 'Failed' },
  { value: 'pending', label: 'Pending' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'delayed', label: 'Delayed' },
  { value: 'waiting-children', label: 'Waiting for children' },
] as const
type Segment = (typeof jobSegments)[number]['value']
export type Period = 'day' | 'week' | 'month'
const jobTypes = [
  'failed',
  'waiting',
  'prioritized',
  'active',
  'completed',
  'delayed',
  'waiting-children',
] as const
type StoredState = (typeof jobTypes)[number]
export type RetainedJob = {
  id: string
  name: string
  state: StoredState
  priority: number
  timestamp: number
  processedOn?: number | undefined
  finishedOn?: number | undefined
}

const segmentOf = (state: StoredState): Segment =>
  state === 'waiting' || state === 'prioritized' ? 'pending' : state

export function periodWindow(period: Period, now: number) {
  const start = new Date(now)
  start.setUTCHours(0, 0, 0, 0)
  if (period === 'week') start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7))
  if (period === 'month') start.setUTCDate(1)
  return { start: start.getTime(), end: now, interval: period === 'day' ? 3600000 : 86400000 }
}

export function executionTime(job: RetainedJob) {
  if (
    job.processedOn === undefined ||
    job.finishedOn === undefined ||
    job.finishedOn < job.processedOn
  )
    return null
  return job.finishedOn - job.processedOn
}

export function summarizeRetainedJobs(jobs: RetainedJob[], period: Period, now = Date.now()) {
  const window = periodWindow(period, now)
  const buckets = Array.from(
    { length: Math.floor((now - window.start) / window.interval) + 1 },
    (_, index) => ({
      time: window.start + index * window.interval,
      volume: 0,
      completed: 0,
      failed: 0,
      durationTotal: 0,
      durationCount: 0,
      maximumDuration: 0,
    })
  )
  let completed = 0
  let failed = 0
  let durationTotal = 0
  let durationCount = 0
  let maximumDuration = 0
  for (const job of jobs) {
    if (
      !['completed', 'failed'].includes(job.state) ||
      job.finishedOn === undefined ||
      job.finishedOn < window.start ||
      job.finishedOn > now
    )
      continue
    if (job.state === 'completed') completed++
    else failed++
    const bucket = buckets[Math.floor((job.finishedOn - window.start) / window.interval)]!
    bucket.volume++
    if (job.state === 'completed') bucket.completed++
    else bucket.failed++
    const duration = executionTime(job)
    if (duration !== null) {
      bucket.durationTotal += duration
      bucket.durationCount++
      bucket.maximumDuration = Math.max(bucket.maximumDuration, duration)
      durationTotal += duration
      durationCount++
      maximumDuration = Math.max(maximumDuration, duration)
    }
  }
  const total = completed + failed
  return {
    ...window,
    buckets: buckets.map(({ durationTotal, maximumDuration, ...bucket }) => ({
      ...bucket,
      averageDuration: bucket.durationCount ? durationTotal / bucket.durationCount : null,
      maximumDuration: bucket.durationCount ? maximumDuration : null,
    })),
    total,
    completed,
    failed,
    durationCount,
    successRate: total ? completed / total : null,
    failureRate: total ? failed / total : null,
    throughput: (total * 60000) / Math.max(now - window.start, 1),
    averageDuration: durationCount ? durationTotal / durationCount : null,
    maximumDuration: durationCount ? maximumDuration : null,
  }
}

// Each read is bounded by the state count at the start. Redis can change during a read.
// These are temporary query results; this module writes no tracking data.
async function readState(queue: Queue, state: StoredState, since?: number) {
  const total = await queue.getJobCountByTypes(state)
  const rows = new Map<string, RetainedJob>()
  for (let offset = 0; offset < total; offset += 250) {
    const jobs = await queue.getJobs([state], offset, Math.min(offset + 249, total - 1), false)
    for (const job of jobs) {
      if (!job || (since !== undefined && job.finishedOn !== undefined && job.finishedOn < since))
        continue
      rows.set(job.id!, projectJob(job, state))
    }
    // Completed and failed sets are sorted by finish time, newest first.
    if (
      since !== undefined &&
      jobs.some((job) => job?.finishedOn !== undefined && job.finishedOn < since)
    )
      break
  }
  return [...rows.values()]
}

function projectJob(job: Job, state: StoredState): RetainedJob {
  return {
    id: job.id!,
    name: job.name,
    state,
    priority: job.priority,
    timestamp: job.timestamp,
    processedOn: job.processedOn,
    finishedOn: job.finishedOn,
  }
}

export async function readQueueMetrics(queue: Queue, period: Period, now = Date.now()) {
  const { start } = periodWindow(period, now)
  const outcomes = await Promise.all(
    ['completed', 'failed'].map((state) => readState(queue, state as StoredState, start))
  )
  const unique = new Map<string, RetainedJob>()
  for (const job of outcomes.flat()) {
    const previous = unique.get(job.id)
    if (!previous || (job.finishedOn ?? 0) >= (previous.finishedOn ?? 0)) unique.set(job.id, job)
  }
  return summarizeRetainedJobs([...unique.values()], period, now)
}

export function parsePriority(value?: string) {
  if (value === undefined || value.trim() === '') return undefined
  if (!/^\d+$/.test(value.trim()) || Number(value) > 2097151)
    throw new Error(
      'Enter a whole priority number from 0 to 2097151. Use 0 for jobs without an explicit priority.'
    )
  return Number(value)
}

export function selectJobs(
  jobs: RetainedJob[],
  state: Segment | undefined,
  priority: number | undefined,
  page: number
) {
  const matched = jobs.filter((job) => priority === undefined || job.priority === priority)
  const counts = {
    'all': matched.length,
    'failed': 0,
    'pending': 0,
    'active': 0,
    'completed': 0,
    'delayed': 0,
    'waiting-children': 0,
  }
  for (const job of matched) counts[segmentOf(job.state)]++
  const selected = matched.filter((job) => state === undefined || segmentOf(job.state) === state)
  selected.sort(
    (a, b) =>
      (b.finishedOn ?? b.timestamp) - (a.finishedOn ?? a.timestamp) || a.id.localeCompare(b.id)
  )
  const offset = (Math.max(1, page) - 1) * 25
  return { rows: selected.slice(offset, offset + 25), total: selected.length, counts }
}

export async function readQueueJobs(
  queue: Queue,
  input: {
    state?: Segment | undefined
    id?: string | undefined
    priority?: string | undefined
    page: number
  }
) {
  const priority = parsePriority(input.priority)
  let jobs: RetainedJob[]
  if (input.id) {
    const job = await queue.getJob(input.id)
    const state = await job?.getState()
    jobs =
      job && state && jobTypes.includes(state as StoredState)
        ? [projectJob(job, state as StoredState)]
        : []
  } else {
    const states = await Promise.all(jobTypes.map((state) => readState(queue, state)))
    // A job can move between states during these API calls. Prefer its current record.
    const unique = new Map<string, RetainedJob>()
    for (const job of states.flat()) {
      if (unique.has(job.id)) {
        const current = await queue.getJob(job.id)
        const state = await current?.getState()
        if (current && state && jobTypes.includes(state as StoredState))
          unique.set(job.id, projectJob(current, state as StoredState))
        else unique.delete(job.id)
      } else unique.set(job.id, job)
    }
    jobs = [...unique.values()]
  }
  return selectJobs(jobs, input.state, priority, input.page)
}

export function jobTiming(job: RetainedJob, now = Date.now()) {
  if (job.state === 'completed' || job.state === 'failed')
    return { elapsed: executionTime(job), timing: 'Execution time' }
  if (job.state === 'active')
    return {
      elapsed: job.processedOn === undefined ? null : Math.max(0, now - job.processedOn),
      timing: 'Running for',
    }
  return { elapsed: Math.max(0, now - job.timestamp), timing: 'Age since added' }
}

export function durationLabel(value: number | null) {
  if (value === null) return 'Unavailable'
  if (value < 1000) return `${Math.round(value)} ms`
  if (value < 60000) return `${(value / 1000).toFixed(1)} s`
  if (value < 3600000)
    return `${Math.floor(value / 60000)} min ${Math.floor((value % 60000) / 1000)} s`
  if (value < 86400000)
    return `${Math.floor(value / 3600000)} h ${Math.floor((value % 3600000) / 60000)} min`
  return `${Math.floor(value / 86400000)} d ${Math.floor((value % 86400000) / 3600000)} h`
}
