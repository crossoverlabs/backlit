import { eq, asc, and, count, ilike } from 'drizzle-orm'

import { tags } from '../db/schema/main.ts'
import { orderFor, offsetFor, contains } from './helpers.ts'
import type {
  Db,
  Tx,
  Option,
  NewTag,
  TagRecord,
  TagsWhere,
  ListQuery,
  ListResult,
  TagsSortColumns,
} from '../types.ts'

/** Reads and writes the tags table. The contact side of the pivot is in the contacts repository. */
export class TagsRepository {
  #db: Db | Tx

  constructor(db: Db | Tx) {
    this.#db = db
  }

  /** The same repository on a transaction. */
  using(tx: Tx) {
    return new TagsRepository(tx)
  }

  async list(query: ListQuery<TagsWhere, TagsSortColumns>): Promise<ListResult<TagRecord>> {
    const { where, sort, page, perPage } = query
    const conditions = and(
      where.search === undefined || where.search.trim() === ''
        ? undefined
        : ilike(tags.name, contains(where.search))
    )

    const [counted] = await this.#db.select({ total: count() }).from(tags).where(conditions)
    const rows = await this.#db
      .select()
      .from(tags)
      .where(conditions)
      .orderBy(...orderFor(sort, { name: tags.name }, asc(tags.name), asc(tags.id)))
      .limit(perPage)
      .offset(offsetFor(page, perPage))

    return { rows, total: counted?.total ?? 0 }
  }

  async find(id: string): Promise<TagRecord | null> {
    const [row] = await this.#db.select().from(tags).where(eq(tags.id, id))
    return row ?? null
  }

  /** Every tag as picker options, by name. */
  async options(): Promise<Option[]> {
    return this.#db.select({ id: tags.id, name: tags.name }).from(tags).orderBy(asc(tags.name))
  }

  async create(values: NewTag): Promise<TagRecord> {
    const [row] = await this.#db.insert(tags).values(values).returning()
    return row!
  }

  async update(id: string, values: Partial<NewTag>): Promise<TagRecord | null> {
    const [row] = await this.#db.update(tags).set(values).where(eq(tags.id, id)).returning()
    return row ?? null
  }

  /** Removes the tag from every contact and deletes it. */
  async delete(id: string): Promise<boolean> {
    const rows = await this.#db.delete(tags).where(eq(tags.id, id)).returning({ id: tags.id })
    return rows.length > 0
  }
}
