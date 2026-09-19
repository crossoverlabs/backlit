import { and, asc, count, desc, eq, isNotNull, sql } from 'drizzle-orm'

import type { Database } from '../db/client.ts'
import { deliveries, deliveryEvents, newsletters } from '../db/schema/main.ts'
import { deliveryStatus } from '../enums/main.ts'

export class DeliveriesRepository {
  #db: Database

  constructor(db: Database) {
    this.#db = db
  }

  /**
   * How many deliveries of one newsletter each status has, plus `all`. The
   * send progress reads it. A status with no delivery has the count 0.
   */
  async countsByStatus(newsletterId: string) {
    const rows = await this.#db
      .select({ status: deliveries.status, total: count() })
      .from(deliveries)
      .where(eq(deliveries.newsletterId, newsletterId))
      .groupBy(deliveries.status)

    const counts = Object.fromEntries(
      ['all', ...deliveryStatus.values].map((status) => [status, 0])
    ) as Record<(typeof deliveryStatus.values)[number] | 'all', number>
    for (const row of rows) {
      counts[row.status] = row.total
      counts.all += row.total
    }

    return counts
  }

  /**
   * The totals and the rates of the report of one newsletter.
   *
   * - A delivery is sent when the provider accepted it, thus it is not
   *   `queued` and not `failed`.
   * - The open rate and the click rate are shares of the delivered emails.
   * - The bounce rate is a share of the sent emails.
   *
   * A rate is 0 when its total is 0.
   */
  async report(newsletterId: string) {
    const [row] = await this.#db
      .select({
        sent: sql<number>`count(*) filter (where ${deliveries.status} not in ('queued', 'failed'))::int`,
        delivered: sql<number>`count(${deliveries.deliveredAt})::int`,
        opened: sql<number>`count(${deliveries.firstOpenedAt})::int`,
        clicked: sql<number>`count(${deliveries.firstClickedAt})::int`,
        bounced: sql<number>`count(${deliveries.bouncedAt})::int`,
        complained: sql<number>`count(${deliveries.complainedAt})::int`,
      })
      .from(deliveries)
      .where(eq(deliveries.newsletterId, newsletterId))

    const totals = row ?? {
      sent: 0,
      delivered: 0,
      opened: 0,
      clicked: 0,
      bounced: 0,
      complained: 0,
    }
    const share = (part: number, total: number) => (total === 0 ? 0 : part / total)

    return {
      ...totals,
      openRate: share(totals.opened, totals.delivered),
      clickRate: share(totals.clicked, totals.delivered),
      bounceRate: share(totals.bounced, totals.sent),
    }
  }

  /**
   * The links of one newsletter that got the most clicks. `clicks` counts each
   * click, and `recipients` counts each recipient one time.
   */
  async topLinks(newsletterId: string, limit = 5) {
    return this.#db
      .select({
        url: sql<string>`${deliveryEvents.url}`,
        clicks: sql<number>`count(*)::int`,
        recipients: sql<number>`count(distinct ${deliveryEvents.deliveryId})::int`,
      })
      .from(deliveryEvents)
      .innerJoin(deliveries, eq(deliveries.id, deliveryEvents.deliveryId))
      .where(
        and(
          eq(deliveries.newsletterId, newsletterId),
          eq(deliveryEvents.type, 'clicked'),
          isNotNull(deliveryEvents.url)
        )
      )
      .groupBy(deliveryEvents.url)
      .orderBy(desc(sql`count(*)`), asc(deliveryEvents.url))
      .limit(limit)
  }

  /**
   * The open rate and the click rate of the emails sent in the last `days`
   * days, and of the emails sent in the `days` days before them. The rates
   * have the same rules as `report()`.
   */
  async engagement(days = 30) {
    const since = sql`now() - make_interval(days => ${days})`
    const before = sql`now() - make_interval(days => ${days * 2})`
    const inNow = sql`${deliveries.sentAt} >= ${since}`
    const inPrior = sql`${deliveries.sentAt} >= ${before} and ${deliveries.sentAt} < ${since}`
    const rate = (column: ReturnType<typeof sql>, window: ReturnType<typeof sql>) =>
      sql<number>`coalesce(
        (count(${column}) filter (where ${window}))::float
          / nullif(count(${deliveries.deliveredAt}) filter (where ${window}), 0),
        0
      )`

    const [row] = await this.#db
      .select({
        openRate: rate(sql`${deliveries.firstOpenedAt}`, inNow),
        clickRate: rate(sql`${deliveries.firstClickedAt}`, inNow),
        priorOpenRate: rate(sql`${deliveries.firstOpenedAt}`, inPrior),
        priorClickRate: rate(sql`${deliveries.firstClickedAt}`, inPrior),
      })
      .from(deliveries)

    return row ?? { openRate: 0, clickRate: 0, priorOpenRate: 0, priorClickRate: 0 }
  }

  /**
   * The report of each newsletter sent in the last `days` days, the oldest
   * first. The rates have the same rules as `report()`.
   */
  async ratesByNewsletter(days = 30) {
    const sent = sql<number>`count(*) filter (where ${deliveries.status} not in ('queued', 'failed'))::int`
    const delivered = sql<number>`count(${deliveries.deliveredAt})::int`
    const share = (part: ReturnType<typeof sql>, total: ReturnType<typeof sql>) =>
      sql<number>`coalesce(${part}::float / nullif(${total}, 0), 0)`

    const rows = await this.#db
      .select({
        id: newsletters.id,
        subject: newsletters.subject,
        sentAt: newsletters.sentAt,
        sent,
        delivered,
        openRate: share(sql`count(${deliveries.firstOpenedAt})`, delivered),
        clickRate: share(sql`count(${deliveries.firstClickedAt})`, delivered),
        bounceRate: share(sql`count(${deliveries.bouncedAt})`, sent),
      })
      .from(newsletters)
      .innerJoin(deliveries, eq(deliveries.newsletterId, newsletters.id))
      .where(
        and(
          eq(newsletters.status, 'sent'),
          sql`${newsletters.sentAt} >= now() - make_interval(days => ${days})`
        )
      )
      .groupBy(newsletters.id)
      .orderBy(asc(newsletters.sentAt), asc(newsletters.id))

    return rows
  }

  /**
   * The links that got the most clicks in the last `days` days, in all
   * newsletters. `clicks` counts each click.
   */
  async topLinksOverall(days = 30, limit = 5) {
    return this.#db
      .select({
        url: sql<string>`${deliveryEvents.url}`,
        clicks: sql<number>`count(*)::int`,
      })
      .from(deliveryEvents)
      .where(
        and(
          eq(deliveryEvents.type, 'clicked'),
          isNotNull(deliveryEvents.url),
          sql`${deliveryEvents.occurredAt} >= now() - make_interval(days => ${days})`
        )
      )
      .groupBy(deliveryEvents.url)
      .orderBy(desc(sql`count(*)`), asc(deliveryEvents.url))
      .limit(limit)
  }
}
