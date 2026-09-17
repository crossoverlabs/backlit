import { eq, asc, and, count } from 'drizzle-orm'

import { lostReasons } from '../db/schema/main.ts'
import { orderFor, offsetFor } from './helpers.ts'
import type {
  Db,
  Tx,
  Option,
  ListQuery,
  ListResult,
  NewLostReason,
  LostReasonRecord,
  LostReasonsWhere,
  LostReasonsSortColumns,
} from '../types.ts'

/** Reads and writes the lost reasons table. */
export class LostReasonsRepository {
  #db: Db | Tx

  constructor(db: Db | Tx) {
    this.#db = db
  }

  /** The same repository on a transaction. */
  using(tx: Tx) {
    return new LostReasonsRepository(tx)
  }

  async list(
    query: ListQuery<LostReasonsWhere, LostReasonsSortColumns>
  ): Promise<ListResult<LostReasonRecord>> {
    const { where, sort, page, perPage } = query
    const conditions = and(
      where.active === undefined ? undefined : eq(lostReasons.active, where.active)
    )

    const [counted] = await this.#db.select({ total: count() }).from(lostReasons).where(conditions)
    const rows = await this.#db
      .select()
      .from(lostReasons)
      .where(conditions)
      .orderBy(
        ...orderFor(sort, { label: lostReasons.label }, asc(lostReasons.label), asc(lostReasons.id))
      )
      .limit(perPage)
      .offset(offsetFor(page, perPage))

    return { rows, total: counted?.total ?? 0 }
  }

  async findByLabel(label: string): Promise<LostReasonRecord | null> {
    const [row] = await this.#db.select().from(lostReasons).where(eq(lostReasons.label, label))
    return row ?? null
  }

  async find(id: string): Promise<LostReasonRecord | null> {
    const [row] = await this.#db.select().from(lostReasons).where(eq(lostReasons.id, id))
    return row ?? null
  }

  /** The active reasons as picker options, by label. */
  async options(): Promise<Option[]> {
    return this.#db
      .select({ id: lostReasons.id, name: lostReasons.label })
      .from(lostReasons)
      .where(eq(lostReasons.active, true))
      .orderBy(asc(lostReasons.label))
  }

  async create(values: NewLostReason): Promise<LostReasonRecord> {
    const [row] = await this.#db.insert(lostReasons).values(values).returning()
    return row!
  }

  async update(id: string, values: Partial<NewLostReason>): Promise<LostReasonRecord | null> {
    const [row] = await this.#db
      .update(lostReasons)
      .set(values)
      .where(eq(lostReasons.id, id))
      .returning()
    return row ?? null
  }

  /** Removes the reason. Fails when lost deals still point at it. */
  async delete(id: string): Promise<boolean> {
    const rows = await this.#db
      .delete(lostReasons)
      .where(eq(lostReasons.id, id))
      .returning({ id: lostReasons.id })
    return rows.length > 0
  }
}
