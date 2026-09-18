import { and, eq, inArray, isNull, sql } from 'drizzle-orm'

import type { Mailer } from './mailer.ts'
import type { Database } from '../db/client.ts'
import { E_EMAIL_NOT_SENT } from '../errors.ts'
import type { IngestService } from './ingest_service.ts'
import { deliveries, deliveryEvents, newsletters } from '../db/schema/main.ts'
import { providerEventSchema } from '../schemas/provider_events.ts'
import { extractLinks, Simulator, type ProviderEventMessage } from './simulator.ts'

const SEND_QUEUE = 'newsletter_send'
const EVENTS_QUEUE = 'provider_events'

/**
 * How many seconds a message stays hidden after a read. If the worker stops
 * before it deletes the message, the message shows again after this time.
 */
const VISIBILITY_SECONDS = 60

type SendBatchMessage = { newsletterId: string; deliveryIds: string[] }
type QueueRow<Message> = { msg_id: string; message: Message }

/** What the worker needs to send real email to the addresses of the team. */
export type ResendPath = {
  mailer: Pick<Mailer, 'prepareNewsletter' | 'sendNewsletter'>
  /** Returns the unsubscribe link of one recipient of one newsletter. */
  unsubscribeUrl: (subscriberId: string, newsletterId: string) => string
}

/**
 * The steps of the worker. A runner calls them again and again: `bin/worker.ts`
 * on a development machine, and an Edge Function that Supabase Cron calls in
 * production. Each step reads some messages, does the work, and deletes each
 * completed message. A message that fails stays in the queue for a retry, and
 * each step is safe to do two times.
 */
export class Worker {
  #db: Database
  #ingest: Pick<IngestService, 'ingestMany'>
  #resend: ResendPath | undefined

  /**
   * Without `resend`, a delivery with the `resend` provider stays `queued`. A
   * spec uses this, so that it sends no email.
   */
  constructor(db: Database, ingest: Pick<IngestService, 'ingestMany'>, resend?: ResendPath) {
    this.#db = db
    this.#ingest = ingest
    this.#resend = resend
  }

  async #read<Message>(queue: string, limit: number) {
    const result = await this.#db.execute<QueueRow<Message>>(
      sql`select msg_id, message from pgmq.read(${queue}, ${VISIBILITY_SECONDS}::int, ${limit}::int)`
    )
    return result.rows
  }

  #deleteMessages(db: Pick<Database, 'execute'>, queue: string, ids: string[]) {
    // Drizzle expands a JavaScript array to a list, so the array is built here.
    const list = sql.join(
      ids.map((id) => sql`${id}::bigint`),
      sql`, `
    )
    return db.execute(sql`select pgmq.delete(${queue}, array[${list}])`)
  }

  /**
   * Sends the deliveries of one batch that have the `resend` provider. The
   * email is composed one time for the newsletter, and each recipient gets an
   * unsubscribe link of their own. Resend reports the subsequent events through
   * its webhook, so this step writes only the status and the message ID.
   *
   * An email that Resend does not accept becomes a `failed` delivery with a
   * `failed` event, because Resend reports nothing for it. Each other error
   * stops the batch, and the message shows again for a retry. The delivery ID
   * is the idempotency key, so the retry sends no second email.
   */
  async #sendThroughResend(
    resend: ResendPath,
    message: SendBatchMessage,
    prepared: Awaited<ReturnType<Mailer['prepareNewsletter']>>
  ) {
    const waiting = await this.#db
      .select()
      .from(deliveries)
      .where(
        and(
          inArray(deliveries.id, message.deliveryIds),
          eq(deliveries.provider, 'resend'),
          eq(deliveries.status, 'queued'),
          isNull(deliveries.providerMessageId)
        )
      )

    for (const delivery of waiting) {
      const now = new Date()
      try {
        const providerMessageId = await resend.mailer.sendNewsletter(prepared, {
          deliveryId: delivery.id,
          email: delivery.email,
          unsubscribeUrl: resend.unsubscribeUrl(delivery.subscriberId, message.newsletterId),
        })
        await this.#db
          .update(deliveries)
          .set({ providerMessageId, status: 'sent', sentAt: now })
          .where(eq(deliveries.id, delivery.id))
      } catch (error) {
        if (!(error instanceof E_EMAIL_NOT_SENT)) throw error

        const reason = error.cause instanceof Object ? JSON.stringify(error.cause) : error.message
        await this.#db.transaction(async (tx) => {
          await tx
            .update(deliveries)
            .set({ status: 'failed', error: reason })
            .where(eq(deliveries.id, delivery.id))
          await tx
            .insert(deliveryEvents)
            .values({ deliveryId: delivery.id, type: 'failed', occurredAt: now })
        })
      }
    }

    return waiting.length
  }

  /**
   * Processes batches of the send queue.
   *
   * A delivery with the `resend` provider gets a real email. A delivery with
   * the `simulator` provider gets a message ID, and the simulator plans its
   * events. The update, the planned events, and the delete of the message are
   * one transaction.
   */
  async processSendBatches(options: { limit?: number } = {}) {
    const messages = await this.#read<SendBatchMessage>(SEND_QUEUE, options.limit ?? 10)
    const links = new Map<string, string[]>()
    const prepared = new Map<string, Awaited<ReturnType<Mailer['prepareNewsletter']>>>()
    let simulated = 0
    let emailed = 0

    for (const { msg_id: messageId, message } of messages) {
      if (!links.has(message.newsletterId)) {
        const [newsletter] = await this.#db
          .select()
          .from(newsletters)
          .where(eq(newsletters.id, message.newsletterId))
        links.set(message.newsletterId, extractLinks(newsletter?.bodyMarkdown ?? ''))
        if (newsletter && this.#resend) {
          prepared.set(newsletter.id, await this.#resend.mailer.prepareNewsletter(newsletter))
        }
      }

      const email = prepared.get(message.newsletterId)
      if (this.#resend && email) {
        emailed += await this.#sendThroughResend(this.#resend, message, email)
      }

      simulated += await this.#db.transaction(async (tx) => {
        // A delivery that has a message ID was processed by an earlier try.
        const accepted = await tx
          .update(deliveries)
          .set({ providerMessageId: sql`'sim-' || ${deliveries.id}::text` })
          .where(
            and(
              inArray(deliveries.id, message.deliveryIds),
              eq(deliveries.provider, 'simulator'),
              eq(deliveries.status, 'queued'),
              isNull(deliveries.providerMessageId)
            )
          )
          .returning({ id: deliveries.id, providerMessageId: deliveries.providerMessageId })

        await new Simulator(tx).schedule(
          accepted.map((delivery) => ({
            id: delivery.id,
            providerMessageId: delivery.providerMessageId ?? `sim-${delivery.id}`,
          })),
          links.get(message.newsletterId) ?? []
        )
        await this.#deleteMessages(tx, SEND_QUEUE, [messageId])
        return accepted.length
      })
    }

    return { batches: messages.length, simulated, emailed }
  }

  /**
   * Puts the deliveries that wait and have no queue message on the send queue
   * again. A delivery can get into this condition when its batch was deleted
   * before a worker could process its provider. It does nothing while the send
   * queue has messages, so it makes no second message for a batch that waits.
   */
  async requeueWaitingDeliveries() {
    const result = await this.#db.execute<{ requeued: number }>(sql`
      with waiting as (
        select
          d.id,
          d.newsletter_id,
          (row_number() over (partition by d.newsletter_id order by d.id) - 1) / 100 as batch_number
        from deliveries d
        join newsletters n on n.id = d.newsletter_id and n.status = 'sending'
        where d.status = 'queued'
          and d.provider_message_id is null
          and not exists (select 1 from pgmq.q_newsletter_send)
      ),
      batches as (
        select jsonb_build_object('newsletterId', newsletter_id, 'deliveryIds', jsonb_agg(id)) as message
        from waiting
        group by newsletter_id, batch_number
      ),
      sent as (
        select pgmq.send(${SEND_QUEUE}, message) from batches
      )
      select (select count(*)::int from waiting) as requeued, (select count(*) from sent) as messages
    `)
    return result.rows[0]?.requeued ?? 0
  }

  /**
   * Gives a batch of the events queue to the ingest service, which writes the
   * batch with one statement. The ingest service accepts events in each
   * sequence and an event that comes two times. Then the step completes
   * each newsletter that has no `queued` delivery.
   */
  async processProviderEvents(options: { limit?: number } = {}) {
    const messages = await this.#read<ProviderEventMessage>(EVENTS_QUEUE, options.limit ?? 500)

    // A message that is not an event can never pass, so it does not stay.
    const items = messages.flatMap(({ message }) => {
      const event = providerEventSchema.safeParse(message.event)
      return event.success ? [{ event: event.data, eventId: message.eventId }] : []
    })
    // If this fails, no message is deleted, and each one shows again for a retry.
    const ingested = await this.#ingest.ingestMany(items)
    if (messages.length > 0) {
      await this.#deleteMessages(
        this.#db,
        EVENTS_QUEUE,
        messages.map((message) => message.msg_id)
      )
    }

    const completed = await this.#db
      .update(newsletters)
      .set({ status: 'sent', sentAt: new Date() })
      .where(
        and(
          eq(newsletters.status, 'sending'),
          sql`not exists (
            select 1 from deliveries d
            where d.newsletter_id = ${newsletters.id} and d.status = 'queued'
          )`
        )
      )
      .returning({ id: newsletters.id })

    return {
      events: messages.length,
      written: ingested.written.length,
      completedNewsletters: completed.map((newsletter) => newsletter.id),
    }
  }
}
