import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, test } from 'node:test'
import { eq, inArray } from 'drizzle-orm'
import pg from 'pg'

import { E_EMAIL_NOT_SENT } from '../src/errors.ts'
import { createDatabase } from '../src/db/client.ts'
import { Worker } from '../src/services/worker.ts'
import { IngestService } from '../src/services/ingest_service.ts'
import { deliveries, deliveryEvents, newsletters, subscribers } from '../src/db/schema/main.ts'

if (!process.env.DATABASE_URL) {
  throw new Error('Set DATABASE_URL to a development database before running database tests.')
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 8,
  connectionTimeoutMillis: 10_000,
})
const db = createDatabase(pool)

// Stop `pnpm worker` before you run this spec. A worker that runs at the same
// time reads the same two queues, and it takes the messages of the spec.
const worker = new Worker(db, new IngestService(db))

after(() => pool.end())

test('sends a team address through the mailer, and marks an email that is not accepted as failed', async (t) => {
  const { rows: waiting } = await pool.query<{ total: number }>(
    `select (select count(*) from pgmq.q_newsletter_send)::int
          + (select count(*) from pgmq.q_provider_events)::int as total`
  )
  if (waiting[0]?.total !== 0) {
    return t.skip('The queues of the development database are not empty.')
  }

  const run = randomUUID()
  const people = await db
    .insert(subscribers)
    .values(
      ['accepted', 'rejected'].map((name) => ({
        email: `worker-test-${run}-${name}@example.invalid`,
        status: 'active' as const,
      }))
    )
    .returning()
  const [newsletter] = await db
    .insert(newsletters)
    .values({ subject: 'Worker spec', bodyMarkdown: 'Body', status: 'sending', recipientCount: 2 })
    .returning()
  assert.ok(newsletter)
  const queued = await db
    .insert(deliveries)
    .values(
      people.map((person) => ({
        newsletterId: newsletter.id,
        subscriberId: person.id,
        email: person.email,
        provider: 'resend' as const,
      }))
    )
    .returning()
  const deliveryIds = queued.map((delivery) => delivery.id)

  t.after(async () => {
    await db.delete(deliveries).where(inArray(deliveries.id, deliveryIds))
    await db.delete(newsletters).where(eq(newsletters.id, newsletter.id))
    await db.delete(subscribers).where(
      inArray(
        subscribers.id,
        people.map((person) => person.id)
      )
    )
  })

  // A mailer that sends no email. It does not accept the second address.
  const sent: { email: string; unsubscribeUrl: string; html: string }[] = []
  const emailing = new Worker(db, new IngestService(db), {
    unsubscribeUrl: (subscriberId, newsletterId) =>
      `https://example.invalid/unsubscribe/${subscriberId}.${newsletterId}`,
    mailer: {
      prepareNewsletter: async (draft) => ({
        newsletterId: draft.id,
        from: '"Spec" <spec@example.invalid>',
        replyTo: null,
        subject: draft.subject,
        html: '<p>Prepared</p>',
      }),
      async sendNewsletter(prepared, recipient) {
        if (recipient.email.includes('rejected')) {
          throw new E_EMAIL_NOT_SENT(['newsletter'], { cause: { name: 'validation_error' } })
        }
        sent.push({ ...recipient, html: prepared.html })
        return `resend-${recipient.deliveryId}`
      },
    },
  })

  await pool.query(`select pgmq.send('newsletter_send', $1::jsonb)`, [
    JSON.stringify({ newsletterId: newsletter.id, deliveryIds }),
  ])
  assert.deepEqual(await emailing.processSendBatches(), { batches: 1, simulated: 0, emailed: 2 })

  const [accepted] = people
  assert.deepEqual(
    sent.map(({ email, unsubscribeUrl }) => ({ email, unsubscribeUrl })),
    [
      {
        email: accepted?.email,
        unsubscribeUrl: `https://example.invalid/unsubscribe/${accepted?.id}.${newsletter.id}`,
      },
    ]
  )

  const saved = await db.select().from(deliveries).where(inArray(deliveries.id, deliveryIds))
  const byEmail = Object.fromEntries(saved.map((delivery) => [delivery.email, delivery]))
  const good = byEmail[accepted?.email ?? '']
  assert.equal(good?.status, 'sent')
  assert.equal(good?.providerMessageId, `resend-${good?.id}`)
  assert.ok(good?.sentAt instanceof Date)

  const bad = byEmail[people[1]?.email ?? '']
  assert.equal(bad?.status, 'failed')
  assert.equal(bad?.error, '{"name":"validation_error"}')
  const events = await db
    .select({ type: deliveryEvents.type })
    .from(deliveryEvents)
    .where(eq(deliveryEvents.deliveryId, bad?.id ?? ''))
  assert.deepEqual(events, [{ type: 'failed' }])

  // No delivery is queued, so the newsletter is complete.
  await emailing.processProviderEvents()
  const [completed] = await db.select().from(newsletters).where(eq(newsletters.id, newsletter.id))
  assert.equal(completed?.status, 'sent')
})

test('sends a batch through the simulator, writes the first events, and completes the newsletter', async (t) => {
  // The worker reads each message of the two queues, so the spec runs only when
  // the queues are empty. It must not process the messages of a real send.
  const { rows: waiting } = await pool.query<{ total: number }>(
    `select (select count(*) from pgmq.q_newsletter_send)::int
          + (select count(*) from pgmq.q_provider_events)::int as total`
  )
  if (waiting[0]?.total !== 0) {
    return t.skip('The queues of the development database are not empty.')
  }

  const run = randomUUID()
  const people = await db
    .insert(subscribers)
    .values(
      [1, 2, 3].map((n) => ({
        email: `worker-test-${run}-${n}@example.invalid`,
        status: 'active' as const,
      }))
    )
    .returning()
  const [newsletter] = await db
    .insert(newsletters)
    .values({
      subject: 'Worker spec',
      bodyMarkdown: '[The guide](https://example.invalid/guide)',
      status: 'sending',
      recipientCount: 3,
    })
    .returning()
  assert.ok(newsletter)
  const queued = await db
    .insert(deliveries)
    .values(
      people.map((person) => ({
        newsletterId: newsletter.id,
        subscriberId: person.id,
        email: person.email,
        provider: 'simulator' as const,
      }))
    )
    .returning()
  const deliveryIds = queued.map((delivery) => delivery.id)

  t.after(async () => {
    // The later events of the deliveries are still in the queue, each with its delay.
    await pool.query(
      `delete from pgmq.q_provider_events where message->'event'->'data'->>'email_id' = any($1)`,
      [deliveryIds.map((id) => `sim-${id}`)]
    )
    await db.delete(deliveries).where(inArray(deliveries.id, deliveryIds))
    await db.delete(newsletters).where(eq(newsletters.id, newsletter.id))
    await db.delete(subscribers).where(
      inArray(
        subscribers.id,
        people.map((person) => person.id)
      )
    )
  })

  await pool.query(`select pgmq.send('newsletter_send', $1::jsonb)`, [
    JSON.stringify({ newsletterId: newsletter.id, deliveryIds }),
  ])

  assert.deepEqual(await worker.processSendBatches(), { batches: 1, simulated: 3, emailed: 0 })
  // A second run finds no message, because the first run deleted it.
  assert.deepEqual(await worker.processSendBatches(), { batches: 0, simulated: 0, emailed: 0 })

  const accepted = await db.select().from(deliveries).where(inArray(deliveries.id, deliveryIds))
  assert.deepEqual(
    accepted.map((delivery) => delivery.providerMessageId).sort(),
    deliveryIds.map((id) => `sim-${id}`).sort()
  )

  // Only the `sent` events have no delay, so only they are visible now.
  const result = await worker.processProviderEvents()
  assert.deepEqual(result, { events: 3, written: 3, completedNewsletters: [newsletter.id] })

  const sent = await db.select().from(deliveries).where(inArray(deliveries.id, deliveryIds))
  assert.deepEqual(
    sent.map((delivery) => delivery.status),
    ['sent', 'sent', 'sent']
  )
  const [completed] = await db.select().from(newsletters).where(eq(newsletters.id, newsletter.id))
  assert.equal(completed?.status, 'sent')
  assert.ok(completed?.sentAt instanceof Date)
})
