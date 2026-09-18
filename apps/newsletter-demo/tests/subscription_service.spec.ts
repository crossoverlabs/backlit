import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, test, type TestContext } from 'node:test'
import { eq } from 'drizzle-orm'
import pg from 'pg'

import { createDatabase } from '../src/db/client.ts'
import { subscribers } from '../src/db/schema/main.ts'
import { subscriberStatus } from '../src/enums/main.ts'
import { SubscriptionService } from '../src/services/subscription_service.ts'
import { UnsubscribeTokenService } from '../src/services/unsubscribe_token.ts'
import { SubscribersRepository } from '../src/repositories/subscribers_repository.ts'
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
const repository = new SubscribersRepository(db)
const verification = new EmailVerificationService(db)
const tokens = new UnsubscribeTokenService('subscription-service-spec-secret')

after(() => pool.end())

/** Makes a service with a mailer that records each email and sends none. */
function serviceWithMailer(options: { fails?: boolean } = {}) {
  const sent: { email: string; confirmUrl: string }[] = []
  const service = new SubscriptionService(
    repository,
    verification,
    tokens,
    {
      async sendConfirmation(input) {
        if (options.fails) throw new Error('The mailer of the spec fails.')
        sent.push(input)
      },
    },
    { publicUrl: 'https://newsletter.example.invalid/' }
  )
  return { service, sent }
}

/** A unique address. The test removes the subscriber when it finishes. */
function address(t: TestContext) {
  const email = `subscription-test-${randomUUID()}@example.invalid`
  t.after(() => db.delete(subscribers).where(eq(subscribers.email, email)))
  return email
}

async function subscriberWith(t: TestContext, status: (typeof subscriberStatus.values)[number]) {
  const [subscriber] = await db
    .insert(subscribers)
    .values({ email: address(t), status })
    .returning()
  assert.ok(subscriber)
  return subscriber
}

test('adds a pending subscriber with the source form and sends one email', async (t) => {
  const { service, sent } = serviceWithMailer()
  const email = address(t)

  await service.subscribe(email)

  const subscriber = await repository.findByEmail(email)
  assert.equal(subscriber?.status, 'pending')
  assert.equal(subscriber?.source, 'form')
  assert.equal(sent.length, 1)
  assert.equal(sent[0]?.email, email)
  assert.match(
    sent[0]?.confirmUrl ?? '',
    /^https:\/\/newsletter\.example\.invalid\/confirm\/[A-Za-z0-9_-]{43}$/
  )
})

test('sends a link that confirms the subscriber', async (t) => {
  const { service, sent } = serviceWithMailer()
  const email = address(t)

  await service.subscribe(email)
  const token = sent[0]?.confirmUrl.split('/').at(-1) ?? ''
  const confirmed = await verification.confirm(token)

  assert.equal(confirmed?.email, email)
  assert.equal(confirmed?.status, 'active')
})

test('sends a new link to a pending address, and the earlier link stops working', async (t) => {
  const { service, sent } = serviceWithMailer()
  const email = address(t)

  await service.subscribe(email)
  await service.subscribe(email)

  assert.equal(sent.length, 2)
  const [first, second] = sent.map((entry) => entry.confirmUrl.split('/').at(-1) ?? '')
  assert.notEqual(first, second)
  assert.equal(await verification.confirm(first ?? ''), null)
  assert.equal((await verification.confirm(second ?? ''))?.email, email)
})

test('sends nothing to an address that is not pending, and keeps its status', async (t) => {
  for (const status of ['active', 'unsubscribed', 'bounced', 'complained'] as const) {
    const { service, sent } = serviceWithMailer()
    const subscriber = await subscriberWith(t, status)

    await service.subscribe(subscriber.email)

    assert.deepEqual(sent, [], status)
    assert.equal((await repository.find(subscriber.id))?.status, status)
  }
})

test('keeps the pending subscriber when the mailer fails', async (t) => {
  const { service } = serviceWithMailer({ fails: true })
  const email = address(t)

  await assert.rejects(service.subscribe(email), /The mailer of the spec fails/)

  assert.equal((await repository.findByEmail(email))?.status, 'pending')
})

test('sends a confirmation only to a pending subscriber', async (t) => {
  const { service, sent } = serviceWithMailer()
  const pending = await subscriberWith(t, 'pending')
  const active = await subscriberWith(t, 'active')

  assert.deepEqual(await service.sendConfirmation(pending.id), { kind: 'sent' })
  assert.deepEqual(await service.sendConfirmation(active.id), { kind: 'not_pending' })
  assert.deepEqual(await service.sendConfirmation(randomUUID()), { kind: 'not_pending' })
  assert.deepEqual(
    sent.map((entry) => entry.email),
    [pending.email]
  )
})

test('unsubscribes a pending and an active subscriber, and sets the date', async (t) => {
  const { service } = serviceWithMailer()

  for (const status of ['pending', 'active'] as const) {
    const subscriber = await subscriberWith(t, status)
    const url = service.unsubscribeUrl(subscriber.id, randomUUID())
    const token = url.split('/').at(-1) ?? ''

    assert.ok(url.startsWith('https://newsletter.example.invalid/unsubscribe/'))
    assert.equal((await service.findByUnsubscribeToken(token))?.id, subscriber.id)
    assert.equal(await service.unsubscribe(token), true)

    const saved = await repository.find(subscriber.id)
    assert.equal(saved?.status, 'unsubscribed', status)
    assert.ok(saved?.unsubscribedAt instanceof Date)

    // A mail client can send the one-click request more than one time.
    assert.equal(await service.unsubscribe(token), true)
  }
})

test('keeps a bounced and a complained status, because it is the suppression', async (t) => {
  const { service } = serviceWithMailer()

  for (const status of ['bounced', 'complained'] as const) {
    const subscriber = await subscriberWith(t, status)
    const token = service.unsubscribeUrl(subscriber.id, randomUUID()).split('/').at(-1) ?? ''

    assert.equal(await service.unsubscribe(token), true)
    assert.equal((await repository.find(subscriber.id))?.status, status)
  }
})

test('rejects an unsubscribe token that is not valid', async (t) => {
  const { service } = serviceWithMailer()
  const subscriber = await subscriberWith(t, 'active')
  const other = new UnsubscribeTokenService('a-different-secret')
  const token = other.sign({ subscriberId: subscriber.id, newsletterId: randomUUID() })

  assert.equal(await service.unsubscribe(token), false)
  assert.equal(await service.unsubscribe('not-a-token'), false)
  assert.equal(await service.findByUnsubscribeToken(token), null)
  assert.equal((await repository.find(subscriber.id))?.status, 'active')
})
