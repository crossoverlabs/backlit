import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { Queue } from 'bullmq'
import { Redis } from 'ioredis'
import { redisUrl } from '../../src/config.ts'

test(
  'producer adds one email per second and one worker processes jobs serially for three seconds',
  { timeout: 25000 },
  async () => {
    const prefix = `backlit-email-test-${randomUUID()}`
    const connection = new Redis(redisUrl, { maxRetriesPerRequest: null })
    const queue = new Queue('emails', { connection, prefix })
    const children: ReturnType<typeof spawn>[] = []
    let output = ''
    const start = (file: string) => {
      const child = spawn(process.execPath, [file], {
        cwd: new URL('../../', import.meta.url),
        env: { ...process.env, BULLMQ_PREFIX: prefix, REDIS_URL: redisUrl },
        stdio: 'pipe',
      })
      child.stdout?.on('data', (chunk) => {
        output += chunk
      })
      child.stderr?.on('data', (chunk) => {
        output += chunk
      })
      children.push(child)
      return child
    }
    const until = async (check: () => Promise<boolean>) => {
      const end = Date.now() + 15000
      while (!(await check())) {
        if (Date.now() > end) throw new Error(`Simulation did not become ready: ${output}`)
        await delay(50)
      }
    }
    try {
      start('bin/worker.ts')
      await until(async () => (await queue.getWorkersCount()) === 1)
      start('bin/seed.ts')
      await until(
        async () => (await queue.getCompletedCount()) + (await queue.getFailedCount()) >= 2
      )
      assert.equal(await queue.getGlobalConcurrency(), 1)
      assert.equal(await queue.getWorkersCount(), 1)
      assert.ok((await queue.getActiveCount()) <= 1)
      assert.ok((await queue.getWaitingCount()) >= 3)
      const jobs = await queue.getJobs(['waiting', 'active', 'completed', 'failed'], 0, -1)
      jobs.sort((a, b) => a.timestamp - b.timestamp)
      assert.ok(jobs.length >= 6)
      for (const [index, job] of jobs.entries()) {
        assert.equal(job.name, 'send-email')
        assert.match(job.data.to, /^[a-z]+@example\.com$/)
        assert.equal(job.opts.attempts, 1)
        if (index) assert.ok(job.timestamp - jobs[index - 1]!.timestamp >= 750)
      }
      assert.ok((jobs.at(-1)!.timestamp - jobs[0]!.timestamp) / (jobs.length - 1) < 1500)
      const finished = jobs
        .filter((job) => job.finishedOn)
        .sort((a, b) => a.processedOn! - b.processedOn!)
      for (const [index, job] of finished.entries()) {
        assert.ok(job.finishedOn! - job.processedOn! >= 2950)
        if (index) assert.ok(job.processedOn! >= finished[index - 1]!.finishedOn!)
      }
    } finally {
      for (const child of children.reverse()) {
        if (child.exitCode === null) {
          const exited = once(child, 'exit')
          child.kill('SIGTERM')
          await exited
        }
      }
      await queue.obliterate({ force: true })
      await queue.close()
      connection.disconnect()
    }
  }
)
