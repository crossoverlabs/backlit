import assert from 'node:assert/strict'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { after, test, type TestContext } from 'node:test'
import { eq } from 'drizzle-orm'
import pg from 'pg'

import { createDatabase } from '../src/db/client.ts'
import { emailVerificationTokens, subscribers } from '../src/db/schema/main.ts'
import { EmailVerificationService } from '../src/services/email_verification_service.ts'

if (!process.env.DATABASE_URL) {
  throw new Error('Set DATABASE_URL to a development database before running database tests.')
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 4,
  connectionTimeoutMillis: 10_000,
})
const db = createDatabase(pool)
const service = new EmailVerificationService(db)

after(() => pool.end())

async function pendingSubscriber(t: TestContext) {
  const id = randomUUID()
  t.after(() => db.delete(subscribers).where(eq(subscribers.id, id)))
  const [subscriber] = await db
    .insert(subscribers)
    .values({ id, email: `verification-test-${id}@example.invalid` })
    .returning()
  assert.ok(subscriber)
  return subscriber
}

test('stores a hash with a 24-hour expiry and replaces previous unused tokens', async (t) => {
  const subscriber = await pendingSubscriber(t)
  const first = await service.createToken(subscriber.id)
  const second = await service.createToken(subscriber.id)
  assert.ok(first)
  assert.ok(second)
  assert.notEqual(first.token, second.token)

  const rows = await db
    .select()
    .from(emailVerificationTokens)
    .where(eq(emailVerificationTokens.subscriberId, subscriber.id))
  assert.equal(rows.length, 2)
  const firstHash = createHash('sha256').update(first.token).digest('hex')
  const secondHash = createHash('sha256').update(second.token).digest('hex')
  assert.ok(rows.find((row) => row.tokenHash === firstHash)?.invalidatedAt)
  const current = rows.find((row) => row.tokenHash === secondHash)
  assert.ok(current)
  assert.equal(current.invalidatedAt, null)
  assert.equal(current.usedAt, null)
  assert.equal(current.expiresAt.getTime() - current.createdAt.getTime(), 86_400_000)
  assert.equal(current.expiresAt.getTime(), second.expiresAt.getTime())

  assert.equal(await service.confirm(first.token), null)
  const [unchanged] = await db.select().from(subscribers).where(eq(subscribers.id, subscriber.id))
  assert.deepEqual(unchanged, subscriber)
})

test('confirmation activates the subscriber and can succeed only once', async (t) => {
  const subscriber = await pendingSubscriber(t)
  const issued = await service.createToken(subscriber.id)
  assert.ok(issued)

  const confirmed = await service.confirm(issued.token)
  assert.ok(confirmed)
  assert.equal(confirmed.status, 'active')
  assert.ok(confirmed.subscribedAt)
  const [verification] = await db
    .select()
    .from(emailVerificationTokens)
    .where(eq(emailVerificationTokens.subscriberId, subscriber.id))
  assert.equal(verification?.usedAt?.getTime(), confirmed.subscribedAt.getTime())
  assert.equal(await service.confirm(issued.token), null)
  assert.equal(await service.createToken(subscriber.id), null)
  const [unchanged] = await db.select().from(subscribers).where(eq(subscribers.id, subscriber.id))
  assert.deepEqual(unchanged, confirmed)
})

test('expired and unknown tokens leave subscriber and token data unchanged', async (t) => {
  const subscriber = await pendingSubscriber(t)
  const issued = await service.createToken(subscriber.id)
  assert.ok(issued)
  const [expired] = await db
    .update(emailVerificationTokens)
    .set({ expiresAt: new Date(Date.now() - 1000) })
    .where(eq(emailVerificationTokens.subscriberId, subscriber.id))
    .returning()

  assert.equal(await service.confirm(issued.token), null)
  assert.equal(await service.confirm(randomBytes(32).toString('base64url')), null)
  assert.equal(await service.confirm('invalid'), null)

  const [unchanged] = await db.select().from(subscribers).where(eq(subscribers.id, subscriber.id))
  assert.deepEqual(unchanged, subscriber)
  const [verification] = await db
    .select()
    .from(emailVerificationTokens)
    .where(eq(emailVerificationTokens.subscriberId, subscriber.id))
  assert.deepEqual(verification, expired)
})

test('an old confirmation link cannot activate an unsubscribed subscriber', async (t) => {
  const subscriber = await pendingSubscriber(t)
  const issued = await service.createToken(subscriber.id)
  assert.ok(issued)
  const [unsubscribed] = await db
    .update(subscribers)
    .set({ status: 'unsubscribed', unsubscribedAt: new Date() })
    .where(eq(subscribers.id, subscriber.id))
    .returning()

  assert.equal(await service.confirm(issued.token), null)
  assert.equal(await service.createToken(subscriber.id), null)
  const [unchanged] = await db.select().from(subscribers).where(eq(subscribers.id, subscriber.id))
  assert.deepEqual(unchanged, unsubscribed)
})

test('concurrent token requests leave only one usable token', async (t) => {
  const subscriber = await pendingSubscriber(t)
  const issued = await Promise.all([
    service.createToken(subscriber.id),
    service.createToken(subscriber.id),
  ])
  const rows = await db
    .select()
    .from(emailVerificationTokens)
    .where(eq(emailVerificationTokens.subscriberId, subscriber.id))
  assert.equal(rows.length, 2)
  assert.equal(rows.filter((row) => row.invalidatedAt === null).length, 1)
  for (const result of issued) assert.ok(result)
})

test('concurrent confirmations consume the token only once', async (t) => {
  const subscriber = await pendingSubscriber(t)
  const issued = await service.createToken(subscriber.id)
  assert.ok(issued)
  const results = await Promise.all([service.confirm(issued.token), service.confirm(issued.token)])
  assert.equal(results.filter((result) => result !== null).length, 1)
})
