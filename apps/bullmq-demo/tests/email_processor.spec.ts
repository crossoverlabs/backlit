import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Job } from 'bullmq'
import { processEmail } from '../src/services/email_processor.ts'

test('simulated email waits three seconds and returns the recipient or a random failure', async (t) => {
  const logs: string[] = []
  const progress: number[] = []
  const job = {
    data: { to: 'alice@example.com' },
    log: async (line: string) => {
      logs.push(line)
    },
    updateProgress: async (value: number) => {
      progress.push(value)
    },
  } as unknown as Job
  const random = t.mock.method(Math, 'random', () => 0.9)
  let started = performance.now()
  assert.deepEqual(await processEmail(job), {
    to: 'alice@example.com',
    status: 'sent',
    simulated: true,
  })
  assert.ok(performance.now() - started >= 2950)
  assert.equal(progress.at(-1), 100)
  assert.ok(logs.some((line) => line.includes('alice@example.com')))
  random.mock.mockImplementation(() => 0.1)
  started = performance.now()
  await assert.rejects(processEmail(job), /Simulated email delivery failed for alice@example.com/)
  assert.ok(performance.now() - started >= 2950)
})

test('invalid recipients fail and cancellation stops processing', async () => {
  await assert.rejects(processEmail({ data: {} } as Job), /valid recipient/)
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(
    processEmail(
      {
        data: { to: 'alice@example.com' },
        log: async () => {},
      } as unknown as Job,
      controller.signal
    ),
    /Cancelled:/
  )
})
