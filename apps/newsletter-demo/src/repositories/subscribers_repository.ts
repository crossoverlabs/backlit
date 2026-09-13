import { and, asc, count, desc, eq, ilike, or, sql } from 'drizzle-orm'

import type { Database } from '../db/client.ts'
import { subscribers } from '../db/schema/main.ts'
import type { subscriberStatus } from '../enums/main.ts'

export class SubscribersRepository {
  #db: Database

  constructor(db: Database) {
    this.#db = db
  }

  async list(query: {
    search?: string
    status?: (typeof subscriberStatus.values)[number]
    page: number
    perPage: number
  }) {
    const search = query.search?.trim()
    const pattern = search ? `%${search.replace(/[\\%_]/g, '\\$&')}%` : undefined
    const conditions = and(
      query.status ? eq(subscribers.status, query.status) : undefined,
      pattern
        ? or(ilike(sql`${subscribers.email}::text`, pattern), ilike(subscribers.name, pattern))
        : undefined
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

  async create(input: {
    email: string
    name: string | null
    status: (typeof subscriberStatus.values)[number]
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
}
