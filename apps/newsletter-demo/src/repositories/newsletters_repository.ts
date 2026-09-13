import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm'

import type { Database } from '../db/client.ts'
import { newsletters } from '../db/schema/main.ts'

export type NewsletterContent = { subject: string; previewText: string; bodyMarkdown: string }
type NewsletterStatus = (typeof newsletters.$inferSelect)['status']
type NewsletterValues = Partial<NewsletterContent & { status: NewsletterStatus }>

export class NewslettersRepository {
  #db: Database

  constructor(db: Database) {
    this.#db = db
  }

  async list(query: { search?: string; status?: NewsletterStatus; page: number; perPage: number }) {
    const search = query.search?.trim()
    const pattern = search ? `%${search.replace(/[\\%_]/g, '\\$&')}%` : undefined
    const conditions = and(
      query.status === undefined ? undefined : eq(newsletters.status, query.status),
      pattern
        ? or(ilike(newsletters.subject, pattern), ilike(newsletters.previewText, pattern))
        : undefined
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
