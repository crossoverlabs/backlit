import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, test, type TestContext } from 'node:test'
import { asc, eq } from 'drizzle-orm'
import pg from 'pg'

import { createDatabase } from '../src/db/client.ts'
import { IngestService } from '../src/services/ingest_service.ts'
import { providerEventSchema, type ProviderEvent } from '../src/schemas/main.ts'
import { deliveries, deliveryEvents, newsletters, subscribers } from '../src/db/schema/main.ts'

if (!process.env.DATABASE_URL) {
  throw new Error('Set DATABASE_URL to a development database before running database tests.')
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 4,
  connectionTimeoutMillis: 10_000,
})
const db = createDatabase(pool)
const service = new IngestService(db)

after(() => pool.end())

/** One active subscriber, one newsletter, and one sent delivery. The test removes them. */
async function sentDelivery(t: TestContext) {
  const messageId = `ingest-test-${randomUUID()}`
  const [subscriber] = await db
    .insert(subscribers)
    .values({ email: `${messageId}@example.invalid`, status: 'active' })
    .returning()
  const [newsletter] = await db
    .insert(newsletters)
    .values({ subject: 'Ingest spec', status: 'sending' })
    .returning()
  assert.ok(subscriber && newsletter)

  const [delivery] = await db
    .insert(deliveries)
    .values({
      newsletterId: newsletter.id,
      subscriberId: subscriber.id,
      email: subscriber.email,
      provider: 'simulator',
      providerMessageId: messageId,
      status: 'queued',
    })
    .returning()
  assert.ok(delivery)

  // The events go with the delivery through the foreign key.
  t.after(async () => {
    await db.delete(deliveries).where(eq(deliveries.id, delivery.id))
    await db.delete(newsletters).where(eq(newsletters.id, newsletter.id))
    await db.delete(subscribers).where(eq(subscribers.id, subscriber.id))
  })

  return { delivery, subscriber, messageId }
}

/** An event in the shape of the Resend webhook, through the schema of the app. */
function event(
  type: string,
  messageId: string,
  at: string,
  data: Record<string, unknown> = {}
): ProviderEvent {
  return providerEventSchema.parse({
    type,
    created_at: at,
    data: { email_id: messageId, to: ['ignored@example.invalid'], ...data },
  })
}

const find = async (id: string) =>
  (await db.select().from(deliveries).where(eq(deliveries.id, id)))[0]

test('writes the events of a delivered, opened, and clicked email', async (t) => {
  const { delivery, messageId } = await sentDelivery(t)

  await service.ingest(event('email.sent', messageId, '2026-09-01T10:00:00.000Z'), randomUUID())
  await service.ingest(
    event('email.delivered', messageId, '2026-09-01T10:00:05.000Z'),
    randomUUID()
  )
  await service.ingest(event('email.opened', messageId, '2026-09-01T11:00:00.000Z'), randomUUID())
  const result = await service.ingest(
    event('email.clicked', messageId, '2026-09-01T11:05:30.000Z', {
      click: { link: 'https://example.invalid/guide', timestamp: '2026-09-01T11:05:00.000Z' },
    }),
    randomUUID()
  )

  assert.deepEqual(result, { kind: 'written', deliveryId: delivery.id, type: 'clicked' })

  const saved = await find(delivery.id)
  assert.equal(saved?.status, 'delivered')
  assert.equal(saved?.sentAt?.toISOString(), '2026-09-01T10:00:00.000Z')
  assert.equal(saved?.deliveredAt?.toISOString(), '2026-09-01T10:00:05.000Z')
  assert.equal(saved?.firstOpenedAt?.toISOString(), '2026-09-01T11:00:00.000Z')
  // The time of a click is the time in the click, not the time of the event.
  assert.equal(saved?.firstClickedAt?.toISOString(), '2026-09-01T11:05:00.000Z')

  const events = await db
    .select({ type: deliveryEvents.type, url: deliveryEvents.url })
    .from(deliveryEvents)
    .where(eq(deliveryEvents.deliveryId, delivery.id))
    .orderBy(asc(deliveryEvents.occurredAt))
  assert.deepEqual(events, [
    { type: 'sent', url: null },
    { type: 'delivered', url: null },
    { type: 'opened', url: null },
    { type: 'clicked', url: 'https://example.invalid/guide' },
  ])
})

test('keeps the earliest open, and counts a click as an open', async (t) => {
  const { delivery, messageId } = await sentDelivery(t)
  const click = (at: string) =>
    event('email.clicked', messageId, at, {
      click: { link: 'https://example.invalid/guide', timestamp: at },
    })

  await service.ingest(click('2026-09-01T12:00:00.000Z'), randomUUID())
  await service.ingest(click('2026-09-01T11:00:00.000Z'), randomUUID())
  await service.ingest(event('email.opened', messageId, '2026-09-01T13:00:00.000Z'), randomUUID())

  const saved = await find(delivery.id)
  assert.equal(saved?.firstClickedAt?.toISOString(), '2026-09-01T11:00:00.000Z')
  assert.equal(saved?.firstOpenedAt?.toISOString(), '2026-09-01T11:00:00.000Z')
})

test('writes an event one time when the provider sends it two times', async (t) => {
  const { delivery, messageId } = await sentDelivery(t)
  const eventId = randomUUID()
  const delivered = event('email.delivered', messageId, '2026-09-01T10:00:05.000Z')

  assert.equal((await service.ingest(delivered, eventId)).kind, 'written')
  assert.deepEqual(await service.ingest(delivered, eventId), { kind: 'duplicate' })

  const events = await db
    .select()
    .from(deliveryEvents)
    .where(eq(deliveryEvents.deliveryId, delivery.id))
  assert.equal(events.length, 1)
})

test('suppresses the subscriber after a hard bounce, and keeps a late delivered event out', async (t) => {
  const { delivery, subscriber, messageId } = await sentDelivery(t)

  await service.ingest(
    event('email.bounced', messageId, '2026-09-01T10:00:08.000Z', {
      bounce: { type: 'Permanent', subType: 'General', message: 'The mailbox does not exist.' },
    }),
    randomUUID()
  )
  await service.ingest(
    event('email.delivered', messageId, '2026-09-01T10:00:09.000Z'),
    randomUUID()
  )

  const saved = await find(delivery.id)
  assert.equal(saved?.status, 'bounced')
  assert.equal(saved?.bounceType, 'hard')
  assert.equal(saved?.error, 'The mailbox does not exist.')
  assert.equal(saved?.bouncedAt?.toISOString(), '2026-09-01T10:00:08.000Z')

  const [suppressed] = await db.select().from(subscribers).where(eq(subscribers.id, subscriber.id))
  assert.equal(suppressed?.status, 'bounced')
})

test('keeps the subscriber active after a soft bounce', async (t) => {
  const { delivery, subscriber, messageId } = await sentDelivery(t)

  await service.ingest(
    event('email.bounced', messageId, '2026-09-01T10:00:08.000Z', {
      bounce: { type: 'Temporary', subType: 'MailboxFull', message: 'The mailbox is full.' },
    }),
    randomUUID()
  )

  assert.equal((await find(delivery.id))?.bounceType, 'soft')
  const [kept] = await db.select().from(subscribers).where(eq(subscribers.id, subscriber.id))
  assert.equal(kept?.status, 'active')
})

test('suppresses the subscriber after a complaint', async (t) => {
  const { delivery, subscriber, messageId } = await sentDelivery(t)

  await service.ingest(
    event('email.delivered', messageId, '2026-09-01T10:00:05.000Z'),
    randomUUID()
  )
  await service.ingest(
    event('email.complained', messageId, '2026-09-01T13:00:00.000Z'),
    randomUUID()
  )

  const saved = await find(delivery.id)
  assert.equal(saved?.status, 'complained')
  assert.equal(saved?.complainedAt?.toISOString(), '2026-09-01T13:00:00.000Z')
  const [suppressed] = await db.select().from(subscribers).where(eq(subscribers.id, subscriber.id))
  assert.equal(suppressed?.status, 'complained')
})

test('writes a delayed event and a failed event', async (t) => {
  const { delivery, messageId } = await sentDelivery(t)

  const delayed = await service.ingest(
    event('email.delivery_delayed', messageId, '2026-09-01T10:01:00.000Z'),
    randomUUID()
  )
  assert.equal(delayed.kind, 'written')
  assert.equal((await find(delivery.id))?.status, 'queued')

  await service.ingest(
    event('email.failed', messageId, '2026-09-01T10:02:00.000Z', {
      failed: { reason: 'The sending quota is reached.' },
    }),
    randomUUID()
  )
  const saved = await find(delivery.id)
  assert.equal(saved?.status, 'failed')
  assert.equal(saved?.error, 'The sending quota is reached.')
})

test('writes a batch of events for many deliveries with one call', async (t) => {
  const first = await sentDelivery(t)
  const second = await sentDelivery(t)
  const repeated = randomUUID()
  const item = (
    type: string,
    messageId: string,
    at: string,
    data = {},
    eventId = randomUUID()
  ) => ({
    event: event(type, messageId, at, data),
    eventId,
  })

  const result = await service.ingestMany([
    // The events of one delivery are not in their sequence.
    item('email.opened', first.messageId, '2026-09-01T11:00:00.000Z'),
    item('email.delivered', first.messageId, '2026-09-01T10:00:05.000Z'),
    item('email.sent', first.messageId, '2026-09-01T10:00:00.000Z'),
    // One event is two times in the batch.
    item('email.sent', second.messageId, '2026-09-01T10:00:00.000Z', {}, repeated),
    item('email.sent', second.messageId, '2026-09-01T10:00:00.000Z', {}, repeated),
    item('email.bounced', second.messageId, '2026-09-01T10:00:04.000Z', {
      bounce: { type: 'Permanent', message: 'The mailbox does not exist.' },
    }),
    item('email.scheduled', second.messageId, '2026-09-01T10:00:00.000Z'),
    item('email.delivered', `none-${randomUUID()}`, '2026-09-01T10:00:00.000Z'),
  ])

  assert.equal(result.ignored, 1)
  // The second copy of the repeated event also has a delivery.
  assert.equal(result.matched, 6)
  assert.equal(result.written.length, 5)

  const one = await find(first.delivery.id)
  assert.equal(one?.status, 'delivered')
  assert.equal(one?.sentAt?.toISOString(), '2026-09-01T10:00:00.000Z')
  assert.equal(one?.firstOpenedAt?.toISOString(), '2026-09-01T11:00:00.000Z')

  const two = await find(second.delivery.id)
  assert.equal(two?.status, 'bounced')
  assert.equal(two?.bounceType, 'hard')
  assert.equal(two?.error, 'The mailbox does not exist.')
  const [suppressed] = await db
    .select()
    .from(subscribers)
    .where(eq(subscribers.id, second.subscriber.id))
  assert.equal(suppressed?.status, 'bounced')

  // A second call with an event that exists writes nothing.
  const again = await service.ingestMany([
    item('email.sent', second.messageId, '2026-09-01T10:00:00.000Z', {}, repeated),
  ])
  assert.deepEqual(again, { ignored: 0, matched: 1, written: [] })
})

test('ignores an event type that it does not know, and an email that has no delivery', async () => {
  const unknownType = event('email.scheduled', 'no-such-message', '2026-09-01T10:00:00.000Z')
  const unknownEmail = event('email.delivered', `none-${randomUUID()}`, '2026-09-01T10:00:00.000Z')

  assert.deepEqual(await service.ingest(unknownType, randomUUID()), { kind: 'ignored' })
  assert.deepEqual(await service.ingest(unknownEmail, randomUUID()), { kind: 'unknown_delivery' })
})
