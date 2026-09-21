import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { backlitRoutes } from '@backlit/hono'

process.env.BULLMQ_PREFIX = `backlit-view-test-${randomUUID()}`
const directory = mkdtempSync(join(tmpdir(), 'backlit-views-'))
process.env.DATABASE_PATH = join(directory, 'operations.sqlite')
const { app } = await import('../../src/app.ts')
const { queues, store, monitor } = await import('../../src/runtime.ts')
const routes = backlitRoutes(app)
const post = async (path: string, payload: unknown) => {
  const response = await routes.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return response.json()
}

test(
  'Backlit views and forms operate on queues and persistent alert records',
  { timeout: 20000 },
  async () => {
    try {
      if (queues.connection.status !== 'ready') await once(queues.connection, 'ready')
      for (const path of [
        '/overview/show',
        '/queues/list',
        '/queues/show/emails',
        '/queues/settings/emails',
        '/jobs/create/emails',
        '/schedules/list',
        '/schedules/create',
        '/alerts/list',
        '/alerts/create',
        '/activity/list',
      ]) {
        const response = await routes.request(path)
        assert.equal(response.status, 200, path)
        const body = await response.json()
        assert.equal(body.kind, 'success', path)
        assert.equal(body.node.kind, 'view', path)
      }
      assert.equal(
        (
          await post('/queues/actions/configure/emails', {
            concurrency: -1,
            max: 0,
            duration: 1000,
          })
        ).kind,
        'error'
      )
      assert.equal(
        (await post('/queues/actions/configure/emails', { concurrency: 2, max: 4, duration: 1000 }))
          .kind,
        'redirect'
      )
      const queue = queues.queue('emails')
      assert.equal(await queue.getGlobalConcurrency(), 2)
      await post('/queues/actions/pause/emails', {})
      assert.equal(
        (
          await post('/jobs/actions/add/emails', {
            to: 'alice@example.com',
            delay: 0,
            attempts: 1,
          })
        ).kind,
        'redirect'
      )
      const jobs = await queue.getWaiting()
      assert.equal(jobs.length, 1)
      const job = jobs[0]!
      assert.equal(
        (await (await routes.request(`/jobs/show/emails/${job.id}`)).json()).kind,
        'success'
      )
      const schedule = {
        queue: 'emails',
        id: 'scheduled-test',
        mode: 'interval',
        every: 60,
        pattern: '',
        timezone: 'UTC',
        to: 'alice@example.com',
        attempts: 1,
      }
      assert.equal((await post('/schedules/actions/create', schedule)).kind, 'redirect')
      assert.equal(
        (await (await routes.request('/schedules/edit/emails/scheduled-test')).json()).kind,
        'success'
      )
      assert.equal(
        (await post('/schedules/actions/update/emails/scheduled-test', { ...schedule, every: 120 }))
          .kind,
        'redirect'
      )
      assert.equal(Number((await queue.getJobScheduler('scheduled-test'))!.every), 120000)
      const rule = {
        name: 'Queue blocked',
        queue: 'emails',
        metric: 'backlog',
        threshold: 0,
        recovery: 0,
        duration: 0,
        window: 60,
        repeat: 30,
        severity: 'critical',
      }
      assert.equal((await post('/alerts/actions/create', rule)).kind, 'redirect')
      await monitor.tick()
      const incident = store.incidents()[0]!
      assert.equal(incident.status, 'open')
      assert.equal((await post(`/alerts/actions/acknowledge/${incident.id}`, {})).kind, 'refresh')
      assert.equal(store.incidents()[0]!.status, 'acknowledged')
      const savedRule = store.rules()[0]!
      assert.equal(
        (await (await routes.request(`/alerts/edit/${savedRule.id}`)).json()).kind,
        'success'
      )
      await post(`/alerts/actions/toggle/${savedRule.id}`, {})
      assert.equal(store.rules()[0]!.enabled, 0)
      assert.equal(store.incidents()[0]!.status, 'closed')
      await post('/schedules/actions/remove/emails/scheduled-test', {})
      await post(`/jobs/actions/cancel/emails/${job.id}`, {})
      assert.equal(await queue.getJob(job.id!), undefined)
      assert.ok(store.activity(1).rows.length >= 8)
    } finally {
      try {
        for (const queue of queues.queues.values()) await queue.obliterate({ force: true })
      } finally {
        await queues.close()
        store.close()
        rmSync(directory, { recursive: true })
      }
    }
  }
)
