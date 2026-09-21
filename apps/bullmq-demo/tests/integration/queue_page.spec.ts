import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { Queue, Worker } from 'bullmq'
import { Redis } from 'ioredis'
import { redisUrl } from '../../src/config.ts'
import { readQueueJobs, readQueueMetrics } from '../../src/services/queue_page.ts'

test(
  'queue page reads retained outcomes, priority filters, paused pending jobs, and native worker counts',
  { timeout: 20000 },
  async () => {
    const prefix = `backlit-page-test-${randomUUID()}`
    const connection = new Redis(redisUrl, { maxRetriesPerRequest: null })
    connection.on('error', () => {})
    const queue = new Queue('page', { connection, prefix })
    let worker: Worker | undefined
    const until = async (check: () => Promise<boolean>) => {
      const end = Date.now() + 5000
      while (!(await check())) {
        if (Date.now() > end) throw new Error('Queue check timed out')
        await delay(20)
      }
    }
    try {
      await queue.pause()
      await queue.addBulk(
        Array.from({ length: 32 }, (_, i) => ({
          name: 'Send receipt',
          data: {},
          opts: { jobId: `receipt-${i}`, priority: i % 2 ? 7 : 0 },
        }))
      )
      await queue.add('Later', {}, { jobId: 'later', delay: 60000, priority: 7 })
      const pending = await readQueueJobs(queue, { state: 'pending', page: 2 })
      assert.equal(pending.total, 32)
      assert.equal(pending.rows.length, 7)
      const priority = await readQueueJobs(queue, { priority: '7', page: 1 })
      assert.equal(priority.counts.pending, 16)
      assert.equal(priority.counts.delayed, 1)
      const exact = await readQueueJobs(queue, { id: 'receipt-1', priority: '7', page: 1 })
      assert.equal(exact.rows[0]!.id, 'receipt-1')
      assert.equal(
        (await readQueueJobs(queue, { id: 'receipt-1', priority: '0', page: 1 })).total,
        0
      )
      assert.equal(
        (await readQueueJobs(queue, { id: 'receipt-1', state: 'failed', page: 1 })).total,
        0
      )
      assert.equal((await readQueueMetrics(queue, 'day')).successRate, null)
      assert.equal(await queue.getWorkersCount(), 0)
      await queue.drain(true)
      worker = new Worker(
        'page',
        async (job) => {
          await delay(30)
          if (job.name === 'failure') throw new Error('Test failure')
          return 'done'
        },
        { connection, prefix, concurrency: 1 }
      )
      worker.on('error', () => {})
      await worker.waitUntilReady()
      await queue.resume()
      const completed = await queue.add('success', {})
      await queue.add('failure', {})
      await queue.add('removed', {}, { removeOnComplete: true })
      await until(
        async () =>
          (await queue.getCompletedCount()) === 1 &&
          (await queue.getFailedCount()) === 1 &&
          (await queue.getActiveCount()) === 0 &&
          (await queue.getWaitingCount()) === 0
      )
      const metrics = await readQueueMetrics(queue, 'day')
      assert.equal(metrics.total, 2)
      assert.equal(metrics.successRate, 0.5)
      assert.equal(metrics.failureRate, 0.5)
      assert.equal(metrics.durationCount, 2)
      assert.ok(metrics.averageDuration! >= 25)
      assert.ok(metrics.maximumDuration! >= metrics.averageDuration!)
      assert.equal(
        metrics.buckets.reduce((sum, bucket) => sum + bucket.volume, 0),
        2
      )
      assert.equal(await queue.getWorkersCount(), 1)
      await worker.close()
      worker = undefined
      assert.equal(await queue.getWorkersCount(), 0)
      await completed.remove()
      assert.equal((await readQueueMetrics(queue, 'day')).total, 1)
    } finally {
      if (worker) await worker.close()
      await queue.obliterate({ force: true })
      await queue.close()
      connection.disconnect()
    }
  }
)
