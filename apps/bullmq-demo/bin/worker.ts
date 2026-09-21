import { Worker, MetricsTime } from 'bullmq'
import { Redis } from 'ioredis'
import { processEmail } from '../src/services/email_processor.ts'
import { cancellationKey, prefix, queueDefinitions, redisUrl } from '../src/config.ts'

const connection = new Redis(redisUrl, { maxRetriesPerRequest: null })
connection.on('error', (error) => console.error('Worker Redis connection:', error.message))
const control = new Redis(redisUrl, {
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
  commandTimeout: 1000,
})
control.on('error', () => {})
const workers = queueDefinitions.map((definition) => {
  const active = new Map<string, number>()
  const worker = new Worker(
    definition.name,
    async (job, _token, signal) => {
      active.set(job.id!, job.processedOn!)
      try {
        return await processEmail(job, signal)
      } finally {
        active.delete(job.id!)
      }
    },
    {
      connection,
      prefix,
      concurrency: definition.concurrency,
      metrics: { maxDataPoints: MetricsTime.ONE_WEEK },
    }
  )
  worker.on('error', (error) => console.error(`${definition.name}:`, error.message))
  worker.on('failed', (job, error) =>
    console.log(`${definition.name}/${job?.id}: ${error.message}`)
  )
  let reading = false
  const timer = setInterval(async () => {
    if (reading || active.size === 0) return
    reading = true
    try {
      for (const [id, started] of active) {
        const key = cancellationKey(definition.name, id, started)
        const reason = await control.get(key)
        if (reason && worker.cancelJob(id, reason)) await control.del(key)
      }
    } catch {
      /* Resume command reads after Redis reconnects. */
    } finally {
      reading = false
    }
  }, 200)
  return { worker, timer }
})
console.log(
  `Demo workers started with prefix ${prefix}. One email worker, concurrency 1, processing time 3 seconds.`
)
let closing = false
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, async () => {
    if (closing) return
    closing = true
    for (const { worker, timer } of workers) {
      clearInterval(timer)
      worker.cancelAllJobs('Worker shutdown')
    }
    await Promise.allSettled(workers.map(({ worker }) => worker.close()))
    control.disconnect()
    connection.disconnect()
  })
