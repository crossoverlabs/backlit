import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { randomUUID } from 'node:crypto'
import { Worker } from 'bullmq'
import { Redis } from 'ioredis'
import { Store } from '../../src/services/store.ts'
import { QueueService } from '../../src/services/queues.ts'
import { Monitor } from '../../src/services/monitor.ts'
import { redisUrl } from '../../src/config.ts'

async function until(check: () => Promise<boolean>, timeout = 10000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    if (await check()) return
    await delay(50)
  }
  assert.fail('Condition did not become true before the deadline.')
}

test(
  'Redis job operations, limits, schedules, events, and active cancellation',
  { timeout: 45000 },
  async () => {
    const prefix = `backlit-test-${randomUUID()}`
    const store = new Store(':memory:')
    const service = new QueueService(store, redisUrl, prefix)
    const connection = new Redis(redisUrl, { maxRetriesPerRequest: null })
    connection.on('error', () => {})
    let worker: Worker | undefined
    let processWorker: ReturnType<typeof spawn> | undefined
    try {
      await service.connection.ping().catch(async () => {
        await once(service.connection, 'ready')
      })
      const queue = service.queue('emails')
      await queue.pause()
      const pending = await queue.add('succeed', { duration: 500 })
      assert.equal((await service.snapshot('emails')).waiting, 1)
      assert.equal((await service.snapshot('emails')).paused, true)
      await service.operate('emails', pending.id!, 'cancel')
      assert.equal(await queue.getJob(pending.id!), undefined)
      const delayed = await queue.add('succeed', { duration: 500 }, { delay: 60000 })
      await service.operate('emails', delayed.id!, 'promote')
      assert.equal(await delayed.getState(), 'waiting')
      await assert.rejects(service.operate('emails', delayed.id!, 'retry'), /now waiting/)
      await delayed.remove()
      await queue.setGlobalConcurrency(1)
      await queue.setGlobalRateLimit(2, 1000)
      assert.equal(await queue.getGlobalConcurrency(), 1)
      assert.deepEqual(await queue.getGlobalRateLimit(), { max: 2, duration: 1000 })
      await queue.removeGlobalRateLimit()
      await queue.upsertJobScheduler(
        'test-schedule',
        { every: 60000 },
        { name: 'succeed', data: { duration: 500 } }
      )
      assert.ok(await queue.getJobScheduler('test-schedule'))
      await queue.upsertJobScheduler(
        'test-schedule',
        { every: 120000 },
        { name: 'succeed', data: { duration: 500 } }
      )
      assert.equal(Number((await queue.getJobScheduler('test-schedule'))!.every), 120000)
      assert.equal(await queue.removeJobScheduler('test-schedule'), true)
      assert.equal(await queue.getJobScheduler('test-schedule'), undefined)
      service.startEvents()
      await Promise.all(service.events.map((e) => e.waitUntilReady()))
      worker = new Worker(
        'emails',
        async (job) => {
          if (job.name === 'once' && job.attemptsMade === 0) throw new Error('Fail first attempt')
          return 'done'
        },
        { connection, prefix }
      )
      await worker.waitUntilReady()
      await queue.resume()
      const failed = await queue.add('once', {})
      await until(async () => (await failed.getState()) === 'failed')
      await service.operate('emails', failed.id!, 'retry')
      await until(async () => (await failed.getState()) === 'completed')
      await service.operate('emails', failed.id!, 'rerun')
      await until(async () => (await failed.getState()) === 'completed')
      await until(async () => store.terminalCounts('emails', 0).completed >= 2)
      assert.equal(store.terminalCounts('emails', 0).failed, 1)
      await worker.close()
      worker = undefined
      processWorker = spawn(process.execPath, ['bin/worker.ts'], {
        cwd: new URL('../../', import.meta.url),
        env: { ...process.env, BULLMQ_PREFIX: prefix, REDIS_URL: redisUrl },
        stdio: 'pipe',
      })
      let workerOutput = ''
      processWorker.stdout?.on('data', (chunk) => {
        workerOutput += chunk
      })
      processWorker.stderr?.on('data', (chunk) => {
        workerOutput += chunk
      })
      await until(async () => workerOutput.includes('Demo workers started'))
      const active = await service.enqueue('emails', {
        to: 'alice@example.com',
        delay: 0,
        attempts: 3,
      })
      await until(async () => (await active.getState()) === 'active')
      await assert.rejects(active.remove(), /locked|processed|lock/i)
      const result = await service.operate('emails', active.id!, 'cancel')
      assert.match(result, /Job cancelled/)
      await delay(1500)
      assert.equal(await active.getState(), 'failed')
      assert.equal((await queue.getJob(active.id!))!.attemptsMade, 1)
      assert.ok(
        store.activity(1).rows.some((row) => row.action === 'cancel' && row.outcome === 'completed')
      )
      const monitor = new Monitor(service, store)
      store.saveRule({
        id: 'connection',
        name: 'Redis connection',
        queue: 'emails',
        metric: 'redis_down',
        threshold: 0,
        recovery: 0,
        duration: 0,
        window: 60,
        repeat: 30,
        severity: 'critical',
        enabled: 1,
      })
      service.connection.disconnect()
      await until(async () => service.connection.status === 'end')
      await monitor.tick()
      assert.equal(store.incidents()[0]!.status, 'open')
      assert.equal((await service.snapshot('emails')).online, false)
      await service.connection.connect()
      await monitor.tick()
      assert.equal(store.incidents()[0]!.status, 'resolved')
    } finally {
      if (processWorker) {
        processWorker.kill('SIGTERM')
        await once(processWorker, 'exit')
      }
      if (worker) await worker.close()
      try {
        if (service.connection.status === 'end') await service.connection.connect()
        for (const queue of service.queues.values()) await queue.obliterate({ force: true })
      } finally {
        await service.close()
        connection.disconnect()
        store.close()
      }
    }
  }
)

test(
  'startup without Redis returns unknown data and rejects writes promptly',
  { timeout: 5000 },
  async () => {
    const store = new Store(':memory:')
    const service = new QueueService(
      store,
      'redis://127.0.0.1:1',
      `backlit-offline-${randomUUID()}`
    )
    try {
      service.startEvents()
      const snapshots = await service.snapshots()
      assert.ok(snapshots.every((snapshot) => !snapshot.online))
      await assert.rejects(
        service.enqueue('emails', { to: 'alice@example.com', delay: 0, attempts: 1 }),
        /Redis is unavailable/
      )
    } finally {
      await service.close()
      store.close()
    }
  }
)
