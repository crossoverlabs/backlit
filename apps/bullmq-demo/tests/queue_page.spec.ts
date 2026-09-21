import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  jobTiming,
  parsePriority,
  periodWindow,
  selectJobs,
  summarizeRetainedJobs,
  type RetainedJob,
} from '../src/services/queue_page.ts'

const now = Date.parse('2026-09-20T12:00:00Z')
const job = (id: string, overrides: Partial<RetainedJob> = {}): RetainedJob => ({
  id,
  name: 'Send receipt',
  priority: 0,
  state: 'completed',
  timestamp: Date.parse('2026-09-20T09:00:00Z'),
  processedOn: Date.parse('2026-09-20T10:00:00Z'),
  finishedOn: Date.parse('2026-09-20T10:00:02Z'),
  ...overrides,
})

test('periods use UTC calendar boundaries, Monday weeks, and zero-filled elapsed intervals', () => {
  assert.equal(periodWindow('week', now).start, Date.parse('2026-09-14T00:00:00Z'))
  assert.equal(periodWindow('month', now).start, Date.parse('2026-09-01T00:00:00Z'))
  const daily = summarizeRetainedJobs([job('one')], 'day', now)
  assert.equal(daily.buckets.length, 13)
  assert.equal(daily.buckets[9]!.volume, 0)
  assert.equal(daily.buckets[10]!.volume, 1)
  assert.equal(daily.buckets[12]!.volume, 0)
  assert.equal(summarizeRetainedJobs([job('one')], 'week', now).buckets.length, 7)
  assert.equal(summarizeRetainedJobs([job('one')], 'month', now).buckets.length, 20)
})

test('metrics use finish time and terminal outcomes; durations use the latest valid execution', () => {
  const rows = [
    job('success'),
    job('failure', { state: 'failed', finishedOn: Date.parse('2026-09-20T10:00:04Z') }),
    job('old', { finishedOn: Date.parse('2026-09-19T23:59:59Z') }),
    job('future', { finishedOn: now + 1 }),
    job('active', { state: 'active' }),
    job('missing', { state: 'failed', processedOn: undefined }),
  ]
  const result = summarizeRetainedJobs(rows, 'day', now)
  assert.equal(result.total, 3)
  assert.equal(result.successRate, 1 / 3)
  assert.equal(result.failureRate, 2 / 3)
  assert.deepEqual(result.buckets[10], {
    time: Date.parse('2026-09-20T10:00:00Z'),
    volume: 3,
    completed: 1,
    failed: 2,
    durationCount: 2,
    averageDuration: 3000,
    maximumDuration: 4000,
  })
  assert.equal(result.buckets[9]!.completed, 0)
  assert.equal(result.buckets[9]!.failed, 0)
  assert.equal(result.buckets[9]!.averageDuration, null)
  assert.equal(result.buckets[9]!.maximumDuration, null)
  assert.equal(result.averageDuration, 3000)
  assert.equal(result.maximumDuration, 4000)
  assert.equal(result.durationCount, 2)
  assert.equal(result.throughput, 3 / 720)
})

test('no outcomes produce unavailable rates and durations rather than invented percentages', () => {
  const result = summarizeRetainedJobs([], 'day', now)
  assert.equal(result.total, 0)
  assert.equal(result.throughput, 0)
  assert.equal(result.successRate, null)
  assert.equal(result.failureRate, null)
  assert.equal(result.averageDuration, null)
  assert.equal(result.maximumDuration, null)
})

test('execution intervals preserve zero durations, gaps, and a job-weighted overall average', () => {
  const at = (id: string, hour: number, duration: number) => {
    const finish = Date.parse(`2026-09-20T${hour}:30:00Z`)
    return job(id, { processedOn: finish - duration, finishedOn: finish })
  }
  const result = summarizeRetainedJobs(
    [
      at('one', 10, 1000),
      at('two', 10, 3000),
      at('three', 11, 8000),
      at('zero', 10, 0),
      job('invalid', { processedOn: now + 1, finishedOn: now }),
    ],
    'day',
    now
  )
  assert.equal(result.buckets[10]!.averageDuration, 4000 / 3)
  assert.equal(result.buckets[10]!.maximumDuration, 3000)
  assert.equal(result.buckets[11]!.averageDuration, 8000)
  assert.equal(result.buckets[11]!.maximumDuration, 8000)
  assert.equal(result.buckets[12]!.volume, 1)
  assert.equal(result.buckets[12]!.averageDuration, null)
  assert.equal(result.averageDuration, 3000)
  assert.equal(result.maximumDuration, 8000)
  const week = summarizeRetainedJobs([at('zero', 10, 0)], 'week', now)
  assert.equal(week.buckets[6]!.averageDuration, 0)
  assert.equal(week.buckets[6]!.maximumDuration, 0)
})

test('throughput uses elapsed time even within the first minute of a period', () => {
  const early = Date.parse('2026-09-20T00:00:30Z')
  const result = summarizeRetainedJobs(
    [
      job('early', {
        processedOn: early - 2000,
        finishedOn: early - 1000,
      }),
    ],
    'day',
    early
  )
  assert.equal(result.throughput, 2)
})

test('priority filtering precedes pagination and segment counts include prioritized waiting jobs', () => {
  const rows = Array.from({ length: 60 }, (_, i) =>
    job(String(i), {
      priority: i % 2 ? 2 : 0,
      state: i % 2 ? 'prioritized' : 'waiting',
    })
  )
  rows.push(job('failed', { state: 'failed', priority: 2 }))
  const selected = selectJobs(rows, 'pending', 2, 2)
  assert.equal(selected.total, 30)
  assert.equal(selected.rows.length, 5)
  assert.equal(selected.counts.pending, 30)
  assert.equal(selected.counts.failed, 1)
  assert.equal(selected.counts.all, 31)
  assert.ok(selected.rows.every((row) => row.priority === 2))
  assert.equal(selectJobs(rows, undefined, 0, 1).total, 30)
  assert.equal(parsePriority('0'), 0)
  assert.equal(parsePriority('2097151'), 2097151)
  for (const invalid of ['-1', '1.5', '2097152', 'urgent'])
    assert.throws(() => parsePriority(invalid))
})

test('job timing distinguishes current execution from age and rejects missing timestamps', () => {
  assert.deepEqual(jobTiming(job('finished'), now), { elapsed: 2000, timing: 'Execution time' })
  assert.equal(
    jobTiming(job('failed', { state: 'failed', processedOn: undefined }), now).elapsed,
    null
  )
  assert.equal(
    jobTiming(job('active', { state: 'active', finishedOn: undefined }), now).elapsed,
    7200000
  )
  assert.deepEqual(jobTiming(job('retry', { state: 'waiting' }), now), {
    elapsed: 10800000,
    timing: 'Age since added',
  })
})
