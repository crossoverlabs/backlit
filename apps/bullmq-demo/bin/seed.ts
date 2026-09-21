import { Queue } from 'bullmq'
import { Redis } from 'ioredis'
import { randomUUID } from 'node:crypto'
import { prefix, redisUrl } from '../src/config.ts'

const connection = new Redis(redisUrl, { maxRetriesPerRequest: 1, enableOfflineQueue: false })
connection.on('error', (error) => console.error('Producer Redis connection:', error.message))
const queue = new Queue('emails', { connection, prefix })
await queue.waitUntilReady()
await queue.setGlobalConcurrency(1)
const recipients = [
  'alice@example.com',
  'bob@example.com',
  'carol@example.com',
  'david@example.com',
]
let index = 0
let pending: Promise<unknown> | undefined
let closing = false
const timer = setInterval(() => {
  if (closing || pending) return
  const to = recipients[index++ % recipients.length]!
  pending = queue
    .add('send-email', { to }, { jobId: randomUUID(), attempts: 1 })
    .catch((error) => console.error('Email producer:', error.message))
    .finally(() => {
      pending = undefined
    })
}, 1000)
console.log(
  'Email producer started: one job per second. Recipients use example.com; delivery is simulated.'
)
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, async () => {
    if (closing) return
    closing = true
    clearInterval(timer)
    await pending
    await queue.close()
    connection.disconnect()
  })
