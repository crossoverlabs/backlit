import { and, count, eq, sql } from 'drizzle-orm'

import type { Database } from '../db/client.ts'
import { newsletters, settings, subscribers } from '../db/schema/main.ts'

/** How many deliveries one message of the send queue holds. */
const BATCH_SIZE = 100

/** The queue that holds one message for each batch of deliveries. Migration 0006 makes it. */
const SEND_QUEUE = 'newsletter_send'

type Draft = typeof newsletters.$inferSelect
type Settings = typeof settings.$inferSelect

/** The values that a send needs and that are absent. The text is for the editor. */
function missingValues(draft: Draft, saved: Settings | undefined) {
  const missing: string[] = []
  if (!draft.subject.trim()) missing.push('the subject of the draft')
  if (!draft.bodyMarkdown.trim()) missing.push('the body of the draft')
  if (!saved?.newsletterName) missing.push('the newsletter name')
  if (!saved?.postalAddress) missing.push('the postal address')
  if (!saved?.fromName) missing.push('the from name')
  if (!saved?.fromEmail) missing.push('the from email')
  return missing
}

/** Starts the send of a newsletter. The worker sends the email of each delivery. */
export class SendService {
  #db: Database

  constructor(db: Database) {
    this.#db = db
  }

  /**
   * Returns what the editor confirms before a send: the audience count, the
   * from address, and the values that are absent. It returns null when the
   * newsletter is not a draft.
   */
  async review(newsletterId: string) {
    const [draft] = await this.#db
      .select()
      .from(newsletters)
      .where(and(eq(newsletters.id, newsletterId), eq(newsletters.status, 'draft')))
    if (!draft) return null

    const [saved] = await this.#db.select().from(settings)
    const [audience] = await this.#db
      .select({ total: count() })
      .from(subscribers)
      .where(eq(subscribers.status, 'active'))

    return {
      subject: draft.subject,
      recipientCount: audience?.total ?? 0,
      from: saved?.fromName && saved.fromEmail ? `${saved.fromName} <${saved.fromEmail}>` : null,
      missing: missingValues(draft, saved),
    }
  }

  /**
   * Starts the send in one transaction: one `queued` delivery for each active
   * subscriber, the new status of the newsletter, and one queue message for
   * each batch of deliveries. Thus a failure leaves the draft as it was, and
   * no delivery exists without a queue message.
   */
  async confirm(newsletterId: string) {
    return this.#db.transaction(async (tx) => {
      // The lock stops a second confirm of the same draft.
      const [draft] = await tx
        .select()
        .from(newsletters)
        .where(and(eq(newsletters.id, newsletterId), eq(newsletters.status, 'draft')))
        .for('update')
      if (!draft) return { kind: 'not_draft' as const }

      const [saved] = await tx.select().from(settings)
      const missing = missingValues(draft, saved)
      if (missing.length > 0) return { kind: 'incomplete' as const, missing }

      // An address of the team gets real email through Resend. Each other
      // address goes to the simulator. The array comes from the settings row
      // in SQL, because Drizzle expands a JavaScript array to a list.
      const inserted = await tx.execute(sql`
        insert into deliveries (newsletter_id, subscriber_id, email, provider)
        select
          ${newsletterId}::uuid,
          s.id,
          s.email,
          (case
            when s.email = any (coalesce((select team_emails from settings where id = 1), '{}'))
              then 'resend'
            else 'simulator'
          end)::delivery_provider
        from subscribers s
        where s.status = 'active'
      `)
      const recipientCount = inserted.rowCount ?? 0
      // The insert wrote no rows, so the transaction has nothing to undo.
      if (recipientCount === 0) return { kind: 'no_recipients' as const }

      await tx
        .update(newsletters)
        .set({ status: 'sending', sendingStartedAt: new Date(), recipientCount })
        .where(eq(newsletters.id, newsletterId))

      await tx.execute(sql`
        select pgmq.send_batch(
          ${SEND_QUEUE},
          (
            select array_agg(batch.message)
            from (
              select jsonb_build_object(
                'newsletterId', ${newsletterId}::uuid,
                'deliveryIds', jsonb_agg(numbered.id)
              ) as message
              from (
                select id, (row_number() over (order by id) - 1) / ${BATCH_SIZE}::int as batch_number
                from deliveries
                where newsletter_id = ${newsletterId}::uuid
              ) as numbered
              group by numbered.batch_number
            ) as batch
          )
        )
      `)

      return {
        kind: 'queued' as const,
        recipientCount,
        batchCount: Math.ceil(recipientCount / BATCH_SIZE),
      }
    })
  }
}
