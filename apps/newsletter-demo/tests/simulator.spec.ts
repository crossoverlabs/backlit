import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, test } from 'node:test'
import pg from 'pg'

import { createDatabase } from '../src/db/client.ts'
import { providerEventSchema } from '../src/schemas/main.ts'
import { extractLinks, planEvents, Simulator } from '../src/services/simulator.ts'

if (!process.env.DATABASE_URL) {
  throw new Error('Set DATABASE_URL to a development database before running database tests.')
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 2,
  connectionTimeoutMillis: 10_000,
})
after(() => pool.end())

const links = ['https://example.invalid/guide', 'https://example.invalid/pricing']
const sentAt = new Date('2026-09-01T10:00:00.000Z')
const delivery = () => {
  const id = randomUUID()
  return { id, providerMessageId: `sim-${id}` }
}

/** The event types of each of many deliveries, as one text for each delivery. */
function outcomes(count: number, withLinks = links) {
  return Array.from({ length: count }, () =>
    planEvents(delivery(), withLinks, sentAt)
      .map((planned) => planned.event.type.replace('email.', ''))
      .join(' ')
  )
}

test('finds the links of a Markdown body', () => {
  const markdown =
    'Read [the guide](https://example.invalid/guide) and ![an image](https://example.invalid/x.png).\n\n- [Pricing](https://example.invalid/pricing)\n- [A mail link](mailto:a@example.invalid)'

  assert.deepEqual(extractLinks(markdown), links)
  assert.deepEqual(extractLinks('No links.'), [])
})

test('plans the same events for the same delivery', () => {
  const one = delivery()

  assert.deepEqual(planEvents(one, links, sentAt), planEvents(one, links, sentAt))
})

test('plans events that the schema of the provider events accepts', () => {
  for (let index = 0; index < 500; index++) {
    const one = delivery()
    for (const planned of planEvents(one, links, sentAt)) {
      assert.deepEqual(providerEventSchema.parse(planned.event), planned.event)
      assert.equal(planned.event.data.email_id, one.providerMessageId)
      assert.ok(planned.eventId.startsWith(`sim_${one.id}_`))
      // The time of the event is the time of the send plus the delay.
      assert.equal(
        new Date(planned.event.created_at).getTime(),
        sentAt.getTime() + planned.delaySeconds * 1000
      )
    }
  }
})

test('plans only the sequences that a real email can have', () => {
  const permitted = new Set([
    'sent bounced',
    'sent delivered',
    'sent delivered complained',
    'sent delivered opened',
    'sent delivered opened clicked',
  ])

  for (const outcome of outcomes(2000)) assert.ok(permitted.has(outcome), outcome)
})

test('gives the shares of the plan, with a tolerance', () => {
  const all = outcomes(20_000)
  const share = (text: string) =>
    all.filter((outcome) => outcome.includes(text)).length / all.length

  assert.ok(Math.abs(share('bounced') - 0.02) < 0.006, `bounced ${share('bounced')}`)
  assert.ok(share('complained') < 0.006, `complained ${share('complained')}`)
  assert.ok(Math.abs(share('opened') - 0.45 * 0.978) < 0.03, `opened ${share('opened')}`)
  assert.ok(Math.abs(share('clicked') - 0.12 * 0.978) < 0.02, `clicked ${share('clicked')}`)
})

test('plans no click for a body that has no link', () => {
  assert.equal(
    outcomes(2000, []).some((outcome) => outcome.includes('clicked')),
    false
  )
})

test('puts each event on the queue with its delay', async () => {
  const simulator = new Simulator(createDatabase(pool))
  const batch = [delivery(), delivery(), delivery()]
  const expected = batch.flatMap((one) => planEvents(one, links, sentAt))
  const ids = expected.map((planned) => planned.eventId)

  try {
    assert.equal(await simulator.schedule(batch, links, sentAt), expected.length)

    const { rows } = await pool.query<{ event_id: string; delay: number }>(
      `select message->>'eventId' as event_id,
              round(extract(epoch from (vt - enqueued_at)))::int as delay
       from pgmq.q_provider_events
       where message->>'eventId' = any($1)`,
      [ids]
    )
    assert.deepEqual(
      Object.fromEntries(rows.map((row) => [row.event_id, row.delay])),
      Object.fromEntries(expected.map((planned) => [planned.eventId, planned.delaySeconds]))
    )
  } finally {
    await pool.query(`delete from pgmq.q_provider_events where message->>'eventId' = any($1)`, [
      ids,
    ])
  }

  assert.equal(await simulator.schedule([], links, sentAt), 0)
})
