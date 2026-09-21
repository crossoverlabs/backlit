import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { Queue, Worker } from 'bullmq'
import { Redis } from 'ioredis'
import { redisUrl } from '../../src/config.ts'
import { Store } from '../../src/services/store.ts'
import { QueueService } from '../../src/services/queues.ts'
import { jobTimeline } from '../../src/services/job_timeline.ts'

test(
  'listener replays history, records retries, recovers from storage failure, and resumes across restarts',
  { timeout: 30000 },
  async () => {
    const namespace = `backlit-events-test-${randomUUID()}`
    const directory = mkdtempSync(join(tmpdir(), 'backlit-events-'))
    const path = join(directory, 'events.sqlite')
    const connection = new Redis(redisUrl, { maxRetriesPerRequest: null })
    const queue = new Queue('emails', { connection, prefix: namespace })
    let store = new Store(path)
    let service = new QueueService(store, redisUrl, namespace)
    let worker: Worker | undefined
    const until = async (check: () => boolean | Promise<boolean>) => {
      const limit = Date.now() + 6000
      while (!(await check())) {
        if (Date.now() > limit) throw new Error('Event check timed out')
        await delay(20)
      }
    }
    const recorded = (id: string, type: string) =>
      store.jobEvents('emails', id).filter((event) => event.type === type)
    try {
      // Create jobs before the dashboard listener exists.
      const delayed = await queue.add(
        'flaky',
        {},
        { attempts: 3, backoff: { type: 'fixed', delay: 60 } }
      )
      const immediate = await queue.add('flaky', {}, { attempts: 2 })
      const exhausted = await queue.add(
        'always-fail',
        {},
        { attempts: 2, backoff: { type: 'fixed', delay: 60 } }
      )
      worker = new Worker(
        'emails',
        async (job) => {
          await job.updateProgress(50)
          if (job.name === 'always-fail' || (job.name === 'flaky' && job.attemptsMade === 0))
            throw new Error(`Failure for ${job.name}`)
          return 'done'
        },
        { connection, prefix: namespace }
      )
      worker.on('error', () => {})
      await until(
        async () =>
          (await delayed.getState()) === 'completed' &&
          (await immediate.getState()) === 'completed' &&
          (await exhausted.getState()) === 'failed'
      )
      service.startEvents()
      await until(() => recorded(exhausted.id!, 'retries-exhausted').length === 1)
      assert.equal(recorded(delayed.id!, 'added').length, 1)
      assert.equal(recorded(delayed.id!, 'active').length, 2)
      assert.equal(recorded(delayed.id!, 'delayed').length, 1)
      assert.equal(recorded(delayed.id!, 'failed').length, 0)
      assert.equal(recorded(delayed.id!, 'completed').length, 1)
      assert.equal(recorded(delayed.id!, 'progress').length, 2)
      assert.ok(recorded(immediate.id!, 'waiting').some((event) => event.payload.prev === 'active'))
      assert.equal(recorded(exhausted.id!, 'failed')[0]!.detail, 'Failure for always-fail')
      assert.equal(recorded(exhausted.id!, 'retries-exhausted')[0]!.payload.attemptsMade, '2')
      const finished = await queue.getJob(delayed.id!)
      const timeline = jobTimeline(store.jobEvents('emails', delayed.id!), {
        state: 'completed',
        attempts: finished!.attemptsMade,
      })
      assert.equal(timeline.at(-1)!.attempts, '2 attempts')

      await exhausted.retry()
      await until(() => recorded(exhausted.id!, 'failed').length === 2)
      assert.ok(recorded(exhausted.id!, 'waiting').some((event) => event.payload.prev === 'failed'))

      // One failed SQLite write must stop the cursor, then replay that event.
      const originalEvent = store.event.bind(store)
      let failOnce = true
      store.event = (...args) => {
        if (args[2] === 'storage-failure' && failOnce) {
          failOnce = false
          throw new Error('Simulated storage failure')
        }
        originalEvent(...args)
      }
      await queue.add('success', {}, { jobId: 'storage-failure' })
      await until(() => recorded('storage-failure', 'completed').length === 1)
      assert.equal(recorded('storage-failure', 'added').length, 1)
      assert.equal(recorded('storage-failure', 'active').length, 1)
      assert.equal(service.eventErrors.size, 0)

      const oldListener = service.events[0]!
      await oldListener.getBackend().disconnect()
      await queue.add('success', {}, { jobId: 'connection-recovery' })
      await until(() => recorded('connection-recovery', 'completed').length === 1)
      assert.notEqual(service.events[0], oldListener)
      assert.equal(recorded('connection-recovery', 'added').length, 1)

      await service.close()
      const before = store.jobEvents('emails', delayed.id!).length
      store.close()
      const offline = await queue.add('success', {}, { jobId: 'while-offline' })
      await until(async () => (await offline.getState()) === 'completed')
      store = new Store(path)
      service = new QueueService(store, redisUrl, namespace)
      service.startEvents()
      await until(() => recorded('while-offline', 'completed').length === 1)
      assert.equal(store.jobEvents('emails', delayed.id!).length, before)
      assert.equal(recorded('while-offline', 'added').length, 1)

      // A trimmed Redis stream is reported, rather than presented as full history.
      await service.close()
      const trimmed = await queue.add('success', {}, { jobId: 'trimmed' })
      await until(async () => (await trimmed.getState()) === 'completed')
      await connection.xtrim(queue.toKey('events'), 'MAXLEN', 1)
      service = new QueueService(store, redisUrl, namespace)
      service.startEvents()
      await until(() => store.eventGaps('emails', 0, Date.now()).length > 0)
    } finally {
      await service.close()
      if (worker) await worker.close()
      await queue.obliterate({ force: true })
      await queue.close()
      connection.disconnect()
      store.close()
      rmSync(directory, { recursive: true })
    }
  }
)
