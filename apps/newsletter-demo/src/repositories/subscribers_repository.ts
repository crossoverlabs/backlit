import { and, asc, count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm'

import type { Database } from '../db/client.ts'
import { subscribers } from '../db/schema/main.ts'
import { subscriberSource, subscriberStatus } from '../enums/main.ts'

export class SubscribersRepository {
  #db: Database

  constructor(db: Database) {
    this.#db = db
  }

  /** Matches a search term against the two fields the list searches. */
  #matchesSearch(search?: string) {
    const term = search?.trim()
    if (!term) {
      return undefined
    }

    const pattern = `%${term.replace(/[\\%_]/g, '\\$&')}%`
    return or(ilike(sql`${subscribers.email}::text`, pattern), ilike(subscribers.name, pattern))
  }

  async list(query: {
    search?: string
    status?: (typeof subscriberStatus.values)[number]
    page: number
    perPage: number
  }) {
    const conditions = and(
      query.status ? eq(subscribers.status, query.status) : undefined,
      this.#matchesSearch(query.search)
    )

    const [counted] = await this.#db.select({ total: count() }).from(subscribers).where(conditions)
    const rows = await this.#db
      .select()
      .from(subscribers)
      .where(conditions)
      .orderBy(desc(subscribers.createdAt), asc(subscribers.id))
      .limit(query.perPage)
      .offset((query.page - 1) * query.perPage)

    return { rows, total: counted?.total ?? 0 }
  }

  /**
   * How many subscribers each status holds, plus `all`.
   *
   * The selected status is not applied. A segment shows what it would hold if
   * it were picked, so applying the selection would zero every other number.
   */
  async countsByStatus(query: { search?: string } = {}) {
    const rows = await this.#db
      .select({ status: subscribers.status, total: count() })
      .from(subscribers)
      .where(this.#matchesSearch(query.search))
      .groupBy(subscribers.status)

    // Every status starts at zero. A status the query returned no row for still
    // has a segment, and a segment with no number reads as though the number
    // were unknown rather than none.
    const counts = Object.fromEntries(
      ['all', ...subscriberStatus.values].map((status) => [status, 0])
    ) as Record<(typeof subscriberStatus.values)[number] | 'all', number>
    for (const row of rows) {
      counts[row.status] = row.total
      counts.all += row.total
    }

    return counts
  }

  async find(id: string) {
    const [subscriber] = await this.#db.select().from(subscribers).where(eq(subscribers.id, id))
    return subscriber ?? null
  }

  /**
   * Saves a subscriber. The dates follow the status the way they do when one
   * is created: a subscriber becomes active or unsubscribed at the moment the
   * status says so, and a status that does not change leaves its date alone.
   *
   * It answers with `duplicate` when another subscriber already holds the
   * email, because the column is unique and the person can fix that.
   */
  async update(
    id: string,
    input: {
      email: string
      name: string | null
      status: (typeof subscriberStatus.values)[number]
    }
  ) {
    const held = await this.find(id)
    if (held === null) {
      return { kind: 'missing' as const }
    }

    const [taken] = await this.#db
      .select({ id: subscribers.id })
      .from(subscribers)
      .where(eq(subscribers.email, input.email))
    if (taken !== undefined && taken.id !== id) {
      return { kind: 'duplicate' as const }
    }

    const now = new Date()
    const changed = held.status !== input.status
    const [subscriber] = await this.#db
      .update(subscribers)
      .set({
        ...input,
        ...(changed && input.status === 'active' && { subscribedAt: now }),
        ...(changed && input.status === 'unsubscribed' && { unsubscribedAt: now }),
      })
      .where(eq(subscribers.id, id))
      .returning()

    return subscriber === undefined
      ? { kind: 'missing' as const }
      : { kind: 'saved' as const, subscriber }
  }

  async findByEmail(email: string) {
    const [subscriber] = await this.#db
      .select()
      .from(subscribers)
      .where(eq(subscribers.email, email))
    return subscriber ?? null
  }

  /**
   * Unsubscribes a pending or an active subscriber, and returns the row. It
   * returns null for each other status. A `bounced` or a `complained` status
   * stays, because it is the suppression of the address.
   */
  async unsubscribe(id: string) {
    const [subscriber] = await this.#db
      .update(subscribers)
      .set({ status: 'unsubscribed', unsubscribedAt: new Date() })
      .where(and(eq(subscribers.id, id), inArray(subscribers.status, ['pending', 'active'])))
      .returning()
    return subscriber ?? null
  }

  /** Returns null when another subscriber already has the email. */
  async create(input: {
    email: string
    name: string | null
    status: (typeof subscriberStatus.values)[number]
    /** The default is `manual`. The public signup sets `form`. */
    source?: (typeof subscriberSource.values)[number]
  }) {
    const now = new Date()
    const [subscriber] = await this.#db
      .insert(subscribers)
      .values({
        ...input,
        subscribedAt: input.status === 'active' ? now : null,
        unsubscribedAt: input.status === 'unsubscribed' ? now : null,
      })
      .onConflictDoNothing({ target: subscribers.email })
      .returning()
    return subscriber ?? null
  }

  /**
   * How many subscribers were subscribed at the end of each of the last
   * `days` days, the oldest day first. A subscriber counts from the day of the
   * subscription to the day before the unsubscription. The dashboard reads it.
   */
  async activeByDay(days = 30) {
    const result = await this.#db.execute<{ day: string; active: number }>(sql`
      select
        to_char(day, 'YYYY-MM-DD') as day,
        (
          select count(*)::int
          from ${subscribers}
          where ${subscribers.subscribedAt} < day + interval '1 day'
            and (
              ${subscribers.unsubscribedAt} is null
              or ${subscribers.unsubscribedAt} >= day + interval '1 day'
            )
        ) as active
      from generate_series(
        current_date - make_interval(days => ${days - 1}),
        current_date,
        interval '1 day'
      ) as day
      order by day
    `)
    return result.rows
  }

  /**
   * How many people subscribed and how many unsubscribed on each of the last
   * `days` days, the oldest day first. A day with no change has the count 0.
   */
  async growthByDay(days = 30) {
    const result = await this.#db.execute<{
      day: string
      subscribed: number
      unsubscribed: number
    }>(sql`
      select
        to_char(day, 'YYYY-MM-DD') as day,
        (
          select count(*)::int
          from ${subscribers}
          where ${subscribers.subscribedAt} >= day
            and ${subscribers.subscribedAt} < day + interval '1 day'
        ) as subscribed,
        (
          select count(*)::int
          from ${subscribers}
          where ${subscribers.unsubscribedAt} >= day
            and ${subscribers.unsubscribedAt} < day + interval '1 day'
        ) as unsubscribed
      from generate_series(
        current_date - make_interval(days => ${days - 1}),
        current_date,
        interval '1 day'
      ) as day
      order by day
    `)
    return result.rows
  }

  /**
   * How many people subscribed and how many unsubscribed in the last `days`
   * days, and in the `days` days before them.
   */
  async movement(days = 30) {
    const since = sql`now() - make_interval(days => ${days})`
    const before = sql`now() - make_interval(days => ${days * 2})`
    const [row] = await this.#db
      .select({
        subscribed: sql<number>`count(*) filter (where ${subscribers.subscribedAt} >= ${since})::int`,
        unsubscribed: sql<number>`count(*) filter (where ${subscribers.unsubscribedAt} >= ${since})::int`,
        priorSubscribed: sql<number>`count(*) filter (where ${subscribers.subscribedAt} >= ${before} and ${subscribers.subscribedAt} < ${since})::int`,
        priorUnsubscribed: sql<number>`count(*) filter (where ${subscribers.unsubscribedAt} >= ${before} and ${subscribers.unsubscribedAt} < ${since})::int`,
      })
      .from(subscribers)

    return row ?? { subscribed: 0, unsubscribed: 0, priorSubscribed: 0, priorUnsubscribed: 0 }
  }

  /**
   * How many people subscribed from each source in the last `days` days. A
   * source with no subscriber has the count 0.
   */
  async countsBySource(days = 30) {
    const rows = await this.#db
      .select({ source: subscribers.source, total: count() })
      .from(subscribers)
      .where(sql`${subscribers.subscribedAt} >= now() - make_interval(days => ${days})`)
      .groupBy(subscribers.source)

    return subscriberSource.values.map((source) => ({
      source,
      total: rows.find((row) => row.source === source)?.total ?? 0,
    }))
  }
}
