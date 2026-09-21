import { UnrecoverableError, type Job } from 'bullmq'
import { setTimeout as delay } from 'node:timers/promises'
import { z } from 'zod'

export const emailPayload = z.object({ to: z.email() })

export async function processEmail(job: Job, signal?: AbortSignal) {
  const parsed = emailPayload.safeParse(job.data)
  if (!parsed.success)
    throw new UnrecoverableError('The job payload must contain a valid recipient in "to".')
  const { to } = parsed.data
  await job.log(`Simulating email delivery to ${to}.`)
  for (let step = 1; step <= 6; step++) {
    try {
      await delay(500, undefined, signal ? { signal } : {})
    } catch (error) {
      if (signal?.aborted)
        throw new UnrecoverableError('Cancelled: operator requested cancellation')
      throw error
    }
    await job.updateProgress(Math.round((step / 6) * 100))
  }
  if (Math.random() < 0.25) {
    await job.log(`Simulated delivery to ${to} failed.`)
    throw new Error(`Simulated email delivery failed for ${to}.`)
  }
  await job.log(`Simulated email delivered to ${to}.`)
  return { to, status: 'sent', simulated: true }
}
