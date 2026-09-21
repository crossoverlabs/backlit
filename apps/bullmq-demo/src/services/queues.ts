import { Queue, QueueEvents, type Job, type JobType } from 'bullmq'
import { Redis } from 'ioredis'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { cancellationKey, prefix, queueDefinitions, redisUrl } from '../config.ts'
import type { Store } from './store.ts'

export const states = [
  'waiting',
  'active',
  'delayed',
  'failed',
  'completed',
  'prioritized',
  'waiting-children',
] as const
export type Snapshot = {
  name: string
  description: string
  online: boolean
  paused: boolean
  waiting: number
  active: number
  delayed: number
  failed: number
  completed: number
  workers: number
  concurrency: number | null
  max: number | null
  duration: number | null
  oldestActive: number
  updated: number
}
export class QueueService {
  readonly connection: Redis
  readonly queues = new Map<string, Queue>()
  readonly events: QueueEvents[] = []
  observedSince = Date.now()
  private closing = false
  private eventRuns: Promise<void>[] = []
  private eventStop = new AbortController()
  readonly eventErrors = new Map<string, string>()
  readonly store: Store
  readonly namespace: string
  readonly url: string
  constructor(store: Store, url = redisUrl, namespace = prefix) {
    this.store = store
    this.namespace = namespace
    this.url = url
    this.connection = new Redis(url, {
      maxRetriesPerRequest: 1,
      connectTimeout: 1500,
      commandTimeout: 2500,
      enableOfflineQueue: false,
      retryStrategy: (times) => Math.min(times * 300, 3000),
    })
    this.connection.on('error', () => {})
    for (const definition of queueDefinitions) {
      const queue = new Queue(definition.name, { connection: this.connection, prefix: namespace })
      queue.on('error', () => {})
      this.queues.set(definition.name, queue)
    }
  }
  queue(name: string) {
    const queue = this.queues.get(name)
    if (!queue) throw new Error('This queue is not registered.')
    return queue
  }
  connectedQueue(name: string) {
    const queue = this.queue(name)
    if (this.connection.status !== 'ready') {
      throw new Error('Redis is unavailable. Start Redis, then try again.')
    }
    return queue
  }
  startEvents() {
    if (this.closing || this.events.length) return
    // Do not start a blocking reader until Redis has connected at least once.
    if (this.connection.status !== 'ready') {
      this.connection.once('ready', () => this.startEvents())
      return
    }
    for (const [name] of this.queues) {
      this.eventRuns.push(this.consumeEvents(name, this.events.length))
    }
  }
  private async consumeEvents(name: string, index: number) {
    while (!this.closing) {
      const cursor = this.store.cursor(name) ?? '0-0'
      const connection = new Redis(this.url, { maxRetriesPerRequest: null, connectTimeout: 1500 })
      connection.on('error', () => {})
      const events = new QueueEvents(name, {
        connection,
        prefix: this.namespace,
        lastEventId: cursor,
        autorun: false,
      })
      connection.disconnect()
      this.events[index] = events
      let interrupted = false
      const interrupt = (error: Error) => {
        if (this.closing || interrupted) return
        interrupted = true
        this.observedSince = Date.now()
        this.eventErrors.set(name, error.message)
        console.error(`${name} event listener:`, error.message)
        // QueueEvents catches callback exceptions. Stop this reader explicitly so
        // no later event can move the durable cursor past an uncommitted event.
        void events.close().catch(() => {})
      }
      events.on('error', interrupt)
      events.on('ioredis:close', () => interrupt(new Error('Redis event connection closed')))
      for (const type of [
        'added',
        'waiting',
        'active',
        'delayed',
        'completed',
        'failed',
        'stalled',
        'removed',
        'waiting-children',
        'retries-exhausted',
        'progress',
        'duplicated',
        'deduplicated',
      ] as const) {
        events.on(type, (args: { jobId: string; failedReason?: string }, id: string) => {
          if (interrupted || this.closing) return
          try {
            this.store.event(name, id, args.jobId, type, args.failedReason ?? '', args)
          } catch (error) {
            interrupt(error instanceof Error ? error : new Error(String(error)))
          }
        })
      }
      try {
        await events.waitUntilReady()
        if (this.closing || interrupted) continue
        const first = await this.connection.xrange(
          this.queue(name).toKey('events'),
          '-',
          '+',
          'COUNT',
          1
        )
        if (cursor !== '0-0' && first[0]) {
          const [milliseconds, sequence] = cursor.split('-').map(BigInt)
          const [firstMilliseconds, firstSequence] = first[0][0].split('-').map(BigInt)
          if (
            firstMilliseconds! > milliseconds! ||
            (firstMilliseconds === milliseconds && firstSequence! > sequence!)
          ) {
            this.store.recordEventGap(name, cursor, first[0][0])
          }
        }
        this.eventErrors.delete(name)
        await events.run()
      } catch (error) {
        interrupt(error instanceof Error ? error : new Error(String(error)))
      } finally {
        await events.close().catch(() => {})
      }
      if (!this.closing) {
        await delay(500, undefined, { signal: this.eventStop.signal }).catch(() => {})
      }
    }
  }
  async snapshot(name: string): Promise<Snapshot> {
    const base = {
      name,
      description: queueDefinitions.find((q) => q.name === name)!.description,
      updated: Date.now(),
    }
    try {
      const queue = this.connectedQueue(name)
      const [counts, paused, workers, concurrency, limit, active] = await Promise.all([
        queue.getJobCounts(...states),
        queue.isPaused(),
        queue.getWorkers(),
        queue.getGlobalConcurrency(),
        queue.getGlobalRateLimit(),
        queue.getActive(0, 99),
      ])
      return {
        ...base,
        online: true,
        paused,
        waiting: (counts.waiting ?? 0) + (counts.prioritized ?? 0),
        active: counts.active ?? 0,
        delayed: counts.delayed ?? 0,
        failed: counts.failed ?? 0,
        completed: counts.completed ?? 0,
        workers: workers.length,
        concurrency: concurrency ?? null,
        max: limit?.max ?? null,
        duration: limit?.duration ?? null,
        oldestActive: Math.max(
          0,
          ...active.map((j) => (Date.now() - (j.processedOn ?? Date.now())) / 1000)
        ),
      }
    } catch {
      return {
        ...base,
        online: false,
        paused: false,
        waiting: 0,
        active: 0,
        delayed: 0,
        failed: 0,
        completed: 0,
        workers: 0,
        concurrency: null,
        max: null,
        duration: null,
        oldestActive: 0,
      }
    }
  }
  async snapshots() {
    return Promise.all([...this.queues.keys()].map((name) => this.snapshot(name)))
  }
  async jobs(name: string, state: string, page: number, id?: string) {
    const queue = this.connectedQueue(name)
    if (id) {
      const job = await queue.getJob(id)
      return { rows: job ? [await this.jobRow(job)] : [], total: job ? 1 : 0 }
    }
    if (!states.includes(state as (typeof states)[number]))
      throw new Error('Select a valid job state.')
    const offset = (page - 1) * 25
    const [jobs, total] = await Promise.all([
      queue.getJobs([state as JobType], offset, offset + 24, false),
      queue.getJobCountByTypes(state as JobType),
    ])
    return { rows: await Promise.all(jobs.filter(Boolean).map((job) => this.jobRow(job))), total }
  }
  async job(name: string, id: string) {
    const job = await this.connectedQueue(name).getJob(id)
    if (!job)
      throw new Error(
        'This job no longer exists. It may have been removed by its retention policy.'
      )
    return job
  }
  async jobRow(job: Job) {
    return {
      id: job.id!,
      name: job.name,
      state: await job.getState(),
      attempts: job.attemptsMade,
      progress:
        typeof job.progress === 'number' ? `${job.progress}%` : JSON.stringify(job.progress),
      created: job.timestamp,
      processed: job.processedOn ?? null,
      finished: job.finishedOn ?? null,
      error: job.failedReason ?? '',
    }
  }
  async operate(
    name: string,
    id: string,
    action: 'retry' | 'rerun' | 'promote' | 'cancel',
    reset = false
  ) {
    try {
      const job = await this.job(name, id)
      const state = await job.getState()
      const dependencies = await job.getDependenciesCount()
      if (
        job.parentKey ||
        job.repeatJobKey ||
        Object.values(dependencies).some((count) => count > 0)
      )
        throw new Error(
          'Use the flow or schedule owner to change this job. Direct actions are disabled for dependent and scheduled jobs.'
        )
      if (action === 'retry' || action === 'rerun') {
        const expected = action === 'retry' ? 'failed' : 'completed'
        if (state !== expected) throw new Error(`This job is now ${state}. Refresh the page.`)
        await job.retry(expected, { resetAttemptsMade: reset, resetAttemptsStarted: reset })
      } else if (action === 'promote') {
        if (state !== 'delayed') throw new Error('This job is no longer delayed. Refresh the page.')
        await job.promote()
      } else if (state === 'active') {
        if (!job.processedOn)
          throw new Error('The worker has not started this job. Refresh the page.')
        const key = cancellationKey(name, id, job.processedOn, this.namespace)
        await this.connection.set(key, 'Operator requested cancellation', 'EX', 30)
        this.store.log(
          name,
          id,
          'cancel',
          'requested',
          'Waiting for the demo worker. This request expires after 30 seconds.'
        )
        for (let n = 0; n < 12; n++) {
          await delay(200)
          const current = await this.job(name, id)
          const currentState = await current.getState()
          if (currentState === 'failed' && current.failedReason.startsWith('Cancelled:')) {
            this.store.log(name, id, 'cancel', 'completed', current.failedReason)
            return 'Job cancelled. Automatic retries are stopped.'
          }
          if (currentState !== 'active')
            throw new Error(`The job changed to ${currentState} before cancellation was confirmed.`)
        }
        return 'Cancellation requested. Check the job state. The request expires after 30 seconds.'
      } else {
        if (!['waiting', 'delayed', 'prioritized', 'paused'].includes(state))
          throw new Error(`A ${state} job cannot be cancelled.`)
        await job.remove({ removeChildren: false })
      }
      this.store.log(name, id, action, 'completed')
      return action === 'cancel'
        ? 'Pending job removed.'
        : action === 'promote'
          ? 'Job is ready to run.'
          : 'Job queued again.'
    } catch (error) {
      this.store.log(
        name,
        id,
        action,
        'failed',
        error instanceof Error ? error.message : 'Operation failed'
      )
      throw error
    }
  }
  async enqueue(name: string, input: { to: string; delay: number; attempts: number }) {
    const job = await this.connectedQueue(name).add(
      'send-email',
      { to: input.to },
      {
        jobId: randomUUID(),
        delay: input.delay * 1000,
        attempts: input.attempts,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: { count: 500 },
        removeOnFail: { count: 500 },
      }
    )
    this.store.log(name, job.id!, 'add', 'completed', input.to)
    return job
  }
  async close() {
    this.closing = true
    this.eventStop.abort()
    await Promise.allSettled(this.events.map((e) => e.close()))
    await Promise.allSettled(this.eventRuns)
    await Promise.allSettled([...this.queues.values()].map((q) => q.close()))
    this.connection.disconnect()
  }
}
