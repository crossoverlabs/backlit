import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm'

import type { Database } from '../db/client.ts'
import { newsletters } from '../db/schema/main.ts'
import { newsletterStatus } from '../enums/main.ts'

export type NewsletterContent = { subject: string; previewText: string; bodyMarkdown: string }
type NewsletterStatus = (typeof newsletters.$inferSelect)['status']
type NewsletterValues = Partial<NewsletterContent & { status: NewsletterStatus }>

export class NewslettersRepository {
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
    return or(ilike(newsletters.subject, pattern), ilike(newsletters.previewText, pattern))
  }

  async list(query: { search?: string; status?: NewsletterStatus; page: number; perPage: number }) {
    const conditions = and(
      query.status === undefined ? undefined : eq(newsletters.status, query.status),
      this.#matchesSearch(query.search)
    )
    const [counted] = await this.#db.select({ total: count() }).from(newsletters).where(conditions)
    const rows = await this.#db
      .select()
      .from(newsletters)
      .where(conditions)
      .orderBy(desc(newsletters.updatedAt), asc(newsletters.id))
      .limit(query.perPage)
      .offset((query.page - 1) * query.perPage)
    return { rows, total: counted?.total ?? 0 }
  }

  /**
   * How many newsletters each status holds, plus `all`.
   *
   * The selected status is not applied. A segment shows what it would hold if
   * it were picked, so every number has to stand for the whole set the search
   * leaves.
   */
  async countsByStatus(query: { search?: string } = {}) {
    const conditions = this.#matchesSearch(query.search)
    const rows = await this.#db
      .select({ status: newsletters.status, total: count() })
      .from(newsletters)
      .where(conditions)
      .groupBy(newsletters.status)

    // Every status starts at zero. A status the query returned no row for still
    // has a segment, and a segment with no number reads as though the number
    // were unknown rather than none.
    const counts = Object.fromEntries(
      ['all', ...newsletterStatus.values].map((status) => [status, 0])
    ) as Record<NewsletterStatus | 'all', number>
    for (const row of rows) {
      counts[row.status] = row.total
      counts.all += row.total
    }

    return counts
  }

  async find(id: string) {
    const [newsletter] = await this.#db.select().from(newsletters).where(eq(newsletters.id, id))
    return newsletter ?? null
  }

  async create(values: NewsletterValues) {
    const [newsletter] = await this.#db.insert(newsletters).values(values).returning()
    return newsletter!
  }

  async update(id: string, values: NewsletterValues, where: { status?: NewsletterStatus } = {}) {
    const [newsletter] = await this.#db
      .update(newsletters)
      .set(values)
      .where(
        and(
          eq(newsletters.id, id),
          where.status === undefined ? undefined : eq(newsletters.status, where.status)
        )
      )
      .returning()
    return newsletter ?? null
  }
}
