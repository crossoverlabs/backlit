import pg from 'pg'
import { parseArgs } from 'node:util'

/**
 * Writes demo data with `generate_series`: subscribers, sent newsletters, one
 * delivery for each recipient, and the events of each delivery.
 *
 *   pnpm db:seed --subscribers=5000 --newsletters=12
 *
 * Each run first removes the data of the previous run, so the counts of a run
 * are the counts in the database. Seed subscribers have an address that ends
 * with `@seed.example.invalid`, and seed newsletters have a subject that starts
 * with `[Seed]`. The script does not change other rows.
 *
 * The values come from a hash of the row IDs and not from `random()`. Thus a
 * delivery and its events agree, and no value needs a second pass.
 *
 * `--dry-run` does all the work in a transaction and then rolls it back.
 */

const { values: args } = parseArgs({
  options: {
    'subscribers': { type: 'string', default: '200' },
    'newsletters': { type: 'string', default: '5' },
    'dry-run': { type: 'boolean', default: false },
  },
})

const subscriberCount = Number.parseInt(args.subscribers, 10)
const newsletterCount = Number.parseInt(args.newsletters, 10)
if (!(subscriberCount >= 0) || !(newsletterCount >= 0)) {
  throw new Error('--subscribers and --newsletters must be whole numbers, 0 or more.')
}

const connectionString = process.env.DATABASE_URL?.trim()
if (!connectionString) {
  throw new Error('Set DATABASE_URL in apps/newsletter-demo/.env before running the seed.')
}

const SEED_BODY = `## What is new

This is a seed newsletter. It shows how a sent issue looks in the report.

- [Read the release notes](https://example.invalid/release-notes)
- [Open the guide](https://example.invalid/guide)
- [See the pricing](https://example.invalid/pricing)
`

/** A number from 0 to 999 that is stable for one delivery and one purpose. */
const roll = (salt: string) =>
  `(abs(hashtext(d.newsletter_id::text || d.subscriber_id::text || '${salt}')) % 1000)`

const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 })
const client = await pool.connect()

try {
  await client.query('begin')

  // The previous run. Events go with their deliveries through the foreign key.
  await client.query(`
    delete from deliveries
    where subscriber_id in (select id from subscribers where email like '%@seed.example.invalid')
       or newsletter_id in (select id from newsletters where subject like '[Seed]%')
  `)
  await client.query(`delete from newsletters where subject like '[Seed]%'`)
  await client.query(`delete from subscribers where email like '%@seed.example.invalid'`)

  // Of each 100 subscribers: 86 active, 6 pending, 4 unsubscribed, 3 bounced,
  // and 1 complained. The signup dates cover the last 180 days.
  await client.query(
    `
    insert into subscribers (email, name, status, source, subscribed_at, unsubscribed_at, created_at, updated_at)
    select
      'person-' || n || '@seed.example.invalid',
      'Seed Person ' || n,
      s.status::subscriber_status,
      (case when n % 3 = 0 then 'manual' else 'form' end)::subscriber_source,
      case when s.status = 'pending' then null else s.created_at + interval '1 hour' end,
      case when s.status = 'unsubscribed' then now() - interval '1 day' else null end,
      s.created_at,
      s.created_at
    from generate_series(1, $1::int) as n
    cross join lateral (
      select
        case
          when n % 100 < 86 then 'active'
          when n % 100 < 92 then 'pending'
          when n % 100 < 96 then 'unsubscribed'
          when n % 100 < 99 then 'bounced'
          else 'complained'
        end as status,
        now() - interval '180 days' * (1 - n::float / greatest($1::int, 1)) as created_at
    ) as s
    `,
    [subscriberCount]
  )

  // One sent newsletter for each week, and the latest one is 7 days old.
  await client.query(
    `
    insert into newsletters (subject, preview_text, body_markdown, status, sending_started_at, sent_at, created_at, updated_at)
    select
      '[Seed] Issue ' || n,
      'The news of week ' || n,
      $2,
      'sent',
      sent.at - interval '5 minutes',
      sent.at,
      sent.at - interval '2 days',
      sent.at
    from generate_series(1, $1::int) as n
    cross join lateral (select now() - interval '7 days' * ($1::int - n + 1) as at) as sent
    `,
    [newsletterCount, SEED_BODY]
  )

  // A newsletter went to each subscriber who was confirmed before the send.
  // Of each 1000 deliveries: 20 bounce (12 hard, 8 soft), 2 get a complaint,
  // and the others are delivered. 45% of the delivered are opened, and 12% of
  // the delivered are clicked.
  await client.query(`
    insert into deliveries (
      newsletter_id, subscriber_id, email, provider, provider_message_id, status, bounce_type,
      sent_at, delivered_at, bounced_at, complained_at, first_opened_at, first_clicked_at, created_at
    )
    select
      d.newsletter_id,
      d.subscriber_id,
      d.email,
      'simulator',
      'seed-' || gen_random_uuid(),
      (case when ${roll('fate')} < 20 then 'bounced' when ${roll('fate')} < 22 then 'complained' else 'delivered' end)::delivery_status,
      (case when ${roll('fate')} < 12 then 'hard' when ${roll('fate')} < 20 then 'soft' end)::bounce_type,
      d.sent_at,
      case when ${roll('fate')} >= 20 then d.sent_at + interval '5 seconds' end,
      case when ${roll('fate')} < 20 then d.sent_at + interval '8 seconds' end,
      case when ${roll('fate')} between 20 and 21 then d.sent_at + interval '3 hours' end,
      case when ${roll('fate')} >= 22 and ${roll('open')} < 450
        then d.sent_at + interval '1 minute' * (5 + ${roll('open-delay')}) end,
      case when ${roll('fate')} >= 22 and ${roll('open')} < 120
        then d.sent_at + interval '1 minute' * (7 + ${roll('open-delay')}) end,
      d.sent_at
    from (
      select
        n.id as newsletter_id,
        s.id as subscriber_id,
        s.email,
        n.sent_at + interval '1 second' * (row_number() over (partition by n.id order by s.id) / 10) as sent_at
      from newsletters n
      join subscribers s
        on s.email like '%@seed.example.invalid'
       and s.subscribed_at is not null
       and s.subscribed_at <= n.sent_at
      where n.subject like '[Seed]%'
    ) as d
  `)

  // The events repeat the dates of the delivery. A click gets one of the three
  // links of the body.
  await client.query(`
    insert into delivery_events (delivery_id, type, url, occurred_at)
    select d.id, e.type::delivery_event_type, e.url, e.occurred_at
    from deliveries d
    join newsletters n on n.id = d.newsletter_id and n.subject like '[Seed]%'
    cross join lateral (
      values
        ('sent', null, d.sent_at),
        ('delivered', null, d.delivered_at),
        ('bounced', null, d.bounced_at),
        ('complained', null, d.complained_at),
        ('opened', null, d.first_opened_at),
        (
          'clicked',
          (array[
            'https://example.invalid/release-notes',
            'https://example.invalid/guide',
            'https://example.invalid/pricing'
          ])[1 + ${roll('link')} % 3],
          d.first_clicked_at
        )
    ) as e (type, url, occurred_at)
    where e.occurred_at is not null
  `)

  await client.query(`
    update newsletters n
    set recipient_count = (select count(*) from deliveries d where d.newsletter_id = n.id)
    where n.subject like '[Seed]%'
  `)

  const { rows } = await client.query<{ name: string; total: number }>(`
    select 'subscribers' as name, count(*)::int as total from subscribers where email like '%@seed.example.invalid'
    union all
    select 'newsletters', count(*)::int from newsletters where subject like '[Seed]%'
    union all
    select 'deliveries', count(*)::int from deliveries d join newsletters n on n.id = d.newsletter_id where n.subject like '[Seed]%'
    union all
    select 'delivery events', count(*)::int from delivery_events e join deliveries d on d.id = e.delivery_id join newsletters n on n.id = d.newsletter_id where n.subject like '[Seed]%'
  `)

  await client.query(args['dry-run'] ? 'rollback' : 'commit')

  console.log(args['dry-run'] ? 'Dry run. Nothing was saved.' : 'Seed data saved.')
  for (const row of rows) console.log(`  ${row.name}: ${row.total}`)
} catch (error) {
  await client.query('rollback')
  throw error
} finally {
  client.release()
  await pool.end()
}
