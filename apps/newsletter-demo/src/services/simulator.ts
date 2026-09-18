import { sql } from 'drizzle-orm'

import type { Database } from '../db/client.ts'
import type { ProviderEvent } from '../schemas/provider_events.ts'

/** The queue of the simulated events. Migration 0006 makes it. */
const EVENTS_QUEUE = 'provider_events'

/** One message of the events queue. The worker gives the two values to the ingest service. */
export type ProviderEventMessage = { eventId: string; event: ProviderEvent }

/** One simulated event, and how many seconds after the send it occurs. */
export type PlannedEvent = ProviderEventMessage & { delaySeconds: number }

/**
 * A number from 0 to 999 that is always the same for one delivery and one
 * purpose (FNV-1a). Thus a spec can predict the outcome of a delivery, and a
 * retry of a batch plans the same events. It uses no API of one runtime,
 * because the worker also runs on Deno.
 */
function roll(deliveryId: string, purpose: string) {
  let hash = 0x811c9dc5
  for (const character of `${deliveryId}:${purpose}`) {
    hash ^= character.codePointAt(0) ?? 0
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0) % 1000
}

/** Returns the addresses of the links in a Markdown body. A simulated click uses one of them. */
export function extractLinks(markdown: string) {
  // The `!` before an image is not the start of a link.
  return [...markdown.matchAll(/(?<!!)\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/g)].map(
    (match) => match[1] ?? ''
  )
}

/**
 * Plans the events of one delivery, in the shape of the Resend webhook. Of
 * each 1000 deliveries, 20 bounce (12 hard and 8 soft) and 2 get a complaint.
 * 45% of the delivered emails are opened and 12% are clicked. The seed uses
 * the same shares.
 */
export function planEvents(
  delivery: { id: string; providerMessageId: string },
  links: string[],
  sentAt: Date
): PlannedEvent[] {
  const planned: PlannedEvent[] = []
  const add = (type: string, delaySeconds: number, data: Partial<ProviderEvent['data']> = {}) => {
    planned.push({
      // The ID is stable, so a retry of the batch writes no event two times.
      eventId: `sim_${delivery.id}_${type}`,
      delaySeconds,
      event: {
        type,
        created_at: new Date(sentAt.getTime() + delaySeconds * 1000).toISOString(),
        data: { email_id: delivery.providerMessageId, ...data },
      },
    })
  }

  add('email.sent', 0)

  const outcome = roll(delivery.id, 'outcome')
  if (outcome < 20) {
    const hard = outcome < 12
    add('email.bounced', 3 + (outcome % 3), {
      bounce: hard
        ? { type: 'Permanent', subType: 'General', message: 'The mailbox does not exist.' }
        : { type: 'Temporary', subType: 'MailboxFull', message: 'The mailbox is full.' },
    })
    return planned
  }

  add('email.delivered', 2 + (outcome % 4))
  if (outcome < 22) {
    add('email.complained', 90 + (outcome % 30))
    return planned
  }

  const engagement = roll(delivery.id, 'engagement')
  if (engagement >= 450) return planned

  const openDelay = 10 + (roll(delivery.id, 'open-delay') % 51)
  add('email.opened', openDelay)

  if (engagement < 120 && links.length > 0) {
    const clickDelay = openDelay + 5 + (roll(delivery.id, 'click-delay') % 20)
    add('email.clicked', clickDelay, {
      click: {
        link: links[roll(delivery.id, 'link') % links.length] ?? '',
        timestamp: new Date(sentAt.getTime() + clickDelay * 1000).toISOString(),
      },
    })
  }

  return planned
}

/**
 * Takes the place of Resend for an address that is not an address of the team.
 * It sends no email. It puts the events that Resend would report on the events
 * queue, each with its delay. The worker gives them to the ingest service, in
 * the same manner as the events of the Resend webhook.
 */
export class Simulator {
  #db: Pick<Database, 'execute'>

  /** It needs only `execute`, so the worker can give it a transaction. */
  constructor(db: Pick<Database, 'execute'>) {
    this.#db = db
  }

  /** Puts the events of a batch of deliveries on the queue with one statement. */
  async schedule(
    deliveries: { id: string; providerMessageId: string }[],
    links: string[],
    sentAt = new Date()
  ) {
    const planned = deliveries.flatMap((delivery) => planEvents(delivery, links, sentAt))
    if (planned.length === 0) return 0

    const rows = planned.map(({ delaySeconds, ...message }) => ({ message, delay: delaySeconds }))
    await this.#db.execute(sql`
      select pgmq.send(${EVENTS_QUEUE}, planned.message, planned.delay)
      from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as planned (message jsonb, delay integer)
    `)
    return planned.length
  }
}
