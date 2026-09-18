import { sql } from 'drizzle-orm'

import type { Database } from '../db/client.ts'
import type { ProviderEvent } from '../schemas/provider_events.ts'
import type { deliveryEvents } from '../db/schema/main.ts'

type DeliveryEventType = (typeof deliveryEvents.$inferSelect)['type']

/** One event and the ID that the provider gave to it. */
export type IngestItem = { event: ProviderEvent; eventId: string }

/** The event type of the app for each event type of the provider. */
const EVENT_TYPES: Partial<Record<string, DeliveryEventType>> = {
  'email.sent': 'sent',
  'email.delivered': 'delivered',
  'email.delivery_delayed': 'delayed',
  'email.bounced': 'bounced',
  'email.complained': 'complained',
  'email.opened': 'opened',
  'email.clicked': 'clicked',
  'email.failed': 'failed',
}

/**
 * The sequence of the delivery statuses, as SQL. A provider can report events
 * in the incorrect sequence, and a status only goes to a status with a larger
 * number. Thus a late `delivered` event does not replace a `bounced` status.
 * An event that is not a status, such as `opened`, has the number -1.
 */
const rank = (status: ReturnType<typeof sql>) => sql`(case ${status}
  when 'queued' then 0
  when 'sent' then 1
  when 'delivered' then 2
  when 'bounced' then 3
  when 'complained' then 3
  when 'failed' then 3
  else -1
end)`

/**
 * Accepts the events of each provider: the Resend webhook and the simulator.
 * It is the only code that writes `delivery_events`, the dates and the status
 * of a delivery, and the suppression of a subscriber. The interface reads only
 * these tables.
 */
export class IngestService {
  #db: Pick<Database, 'execute'>

  constructor(db: Pick<Database, 'execute'>) {
    this.#db = db
  }

  /**
   * Writes one event. `eventId` is the ID that the provider gave to the event,
   * and a provider can send one event more than one time. The result tells
   * what occurred, and no result is an error: the caller always accepts the
   * event, so that the provider does not send it again.
   */
  async ingest(event: ProviderEvent, eventId: string) {
    if (EVENT_TYPES[event.type] === undefined) return { kind: 'ignored' as const }

    const result = await this.ingestMany([{ event, eventId }])
    const [written] = result.written
    if (written) return { kind: 'written' as const, ...written }
    return { kind: result.matched === 0 ? ('unknown_delivery' as const) : ('duplicate' as const) }
  }

  /**
   * Writes a batch of events with one statement, so that the time for a batch
   * does not grow with its size. The statement does three writes, each from the
   * result of the one before it:
   *
   * 1. It inserts the events. An event ID that exists is left out, so the
   *    subsequent steps see only the new events.
   * 2. It updates each delivery from its new events: the dates, the first open
   *    and the first click, the bounce type, the error, and the status.
   * 3. It suppresses the subscriber of a hard bounce or a complaint. A send
   *    selects only active subscribers. A soft bounce changes nothing.
   *
   * The first open and the first click are the earliest ones. A click is also
   * an open, because some mail clients do not report an open. The time of a
   * click is the time in the click, not the time of the event.
   */
  async ingestMany(items: IngestItem[]) {
    const rows = items.flatMap(({ event, eventId }) => {
      const type = EVENT_TYPES[event.type]
      if (type === undefined) return []

      return {
        event_id: eventId,
        email_id: event.data.email_id,
        type,
        url: type === 'clicked' ? (event.data.click?.link ?? null) : null,
        occurred_at:
          type === 'clicked' && event.data.click ? event.data.click.timestamp : event.created_at,
        hard: type === 'bounced' && event.data.bounce?.type === 'Permanent',
        error:
          type === 'bounced'
            ? (event.data.bounce?.message ?? null)
            : type === 'failed'
              ? (event.data.failed?.reason ?? null)
              : null,
      }
    })
    const ignored = items.length - rows.length
    if (rows.length === 0) return { ignored, matched: 0, written: [] }

    const result = await this.#db.execute<{
      matched: number
      written: { deliveryId: string; type: DeliveryEventType }[]
    }>(sql`
      with input as (
        select *
        from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as event (
          event_id text, email_id text, type text, url text,
          occurred_at timestamptz, hard boolean, error text
        )
      ),
      matched as (
        select input.*, d.id as delivery_id
        from input
        join deliveries d on d.provider_message_id = input.email_id
      ),
      written as (
        insert into delivery_events (delivery_id, type, url, provider_event_id, occurred_at)
        select delivery_id, type::delivery_event_type, url, event_id, occurred_at
        from matched
        on conflict (provider_event_id) do nothing
        returning delivery_id, type::text as type, provider_event_id, occurred_at
      ),
      changes as (
        select
          w.delivery_id,
          min(w.occurred_at) filter (where w.type = 'sent') as sent_at,
          min(w.occurred_at) filter (where w.type = 'delivered') as delivered_at,
          min(w.occurred_at) filter (where w.type = 'bounced') as bounced_at,
          min(w.occurred_at) filter (where w.type = 'complained') as complained_at,
          min(w.occurred_at) filter (where w.type in ('opened', 'clicked')) as opened_at,
          min(w.occurred_at) filter (where w.type = 'clicked') as clicked_at,
          bool_or(m.hard) as hard,
          bool_or(w.type = 'bounced') as bounced,
          bool_or(w.type = 'complained') as complained,
          max(m.error) as error,
          (array_agg(w.type order by ${rank(sql`w.type`)} desc, w.occurred_at))[1] as status
        from written w
        join matched m on m.event_id = w.provider_event_id
        group by w.delivery_id
      ),
      updated as (
        update deliveries d
        set
          status = case
            when ${rank(sql`c.status`)} > ${rank(sql`d.status::text`)} then c.status::delivery_status
            else d.status
          end,
          sent_at = coalesce(d.sent_at, c.sent_at),
          delivered_at = coalesce(d.delivered_at, c.delivered_at),
          bounced_at = coalesce(d.bounced_at, c.bounced_at),
          complained_at = coalesce(d.complained_at, c.complained_at),
          first_opened_at = least(d.first_opened_at, c.opened_at),
          first_clicked_at = least(d.first_clicked_at, c.clicked_at),
          bounce_type = case
            when c.bounced then (case when c.hard then 'hard' else 'soft' end)::bounce_type
            else d.bounce_type
          end,
          error = coalesce(c.error, d.error)
        from changes c
        where d.id = c.delivery_id
        returning d.subscriber_id, c.hard, c.complained
      ),
      suppressed as (
        update subscribers s
        set
          status = (case when u.hard then 'bounced' else 'complained' end)::subscriber_status,
          -- Drizzle sets this column only for its own updates.
          updated_at = now()
        from updated u
        where s.id = u.subscriber_id and s.status = 'active' and (u.hard or u.complained)
        returning s.id
      )
      select
        (select count(*)::int from matched) as matched,
        (
          select coalesce(jsonb_agg(jsonb_build_object('deliveryId', delivery_id, 'type', type)), '[]')
          from written
        ) as written
    `)

    const [summary] = result.rows
    return { ignored, matched: summary?.matched ?? 0, written: summary?.written ?? [] }
  }
}
