import { parseArgs } from 'node:util'
import { setTimeout as wait } from 'node:timers/promises'

import { pool, services } from '../src/container.ts'

/**
 * Runs the steps of the worker on a development machine, again and again:
 *
 *   pnpm worker
 *   pnpm worker --once          One pass, then stop.
 *   pnpm worker --interval=5    Seconds between two passes with no work. Default: 2.
 *   pnpm worker --requeue       First put each delivery that waits with no
 *                               queue message on the send queue again.
 *
 * In production, an Edge Function that Supabase Cron calls does the same steps.
 * The worker sends real email to the addresses of the team, so this script
 * needs each variable of `.env`. Stop it with Ctrl+C. A message that is not
 * completed shows in the queue again after one minute.
 */

const { values: args } = parseArgs({
  options: {
    once: { type: 'boolean', default: false },
    requeue: { type: 'boolean', default: false },
    interval: { type: 'string', default: '2' },
  },
})

const { worker } = services

let stopped = false
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    stopped = true
    console.log('The worker stops after this pass.')
  })
}

try {
  if (args.requeue) {
    console.log(`Requeued ${await worker.requeueWaitingDeliveries()} deliveries.`)
  }

  while (!stopped) {
    const sends = await worker.processSendBatches()
    const events = await worker.processProviderEvents()

    if (sends.batches > 0) {
      console.log(
        `Send: ${sends.batches} batches, ${sends.simulated} simulated, ${sends.emailed} through Resend.`
      )
    }
    if (events.events > 0) {
      console.log(`Events: ${events.events} read, ${events.written} written.`)
    }
    for (const id of events.completedNewsletters) console.log(`Newsletter ${id} is sent.`)

    if (args.once) break
    // With work in the last pass, the next pass starts immediately.
    if (sends.batches === 0 && events.events === 0) {
      await wait(Number.parseFloat(args.interval) * 1000)
    }
  }
} finally {
  await pool.end()
}
