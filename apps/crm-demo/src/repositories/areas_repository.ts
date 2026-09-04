import { eq, or, asc, and, count, ilike } from 'drizzle-orm'

import { areas } from '../db/schema/main.ts'
import { orderFor, offsetFor, contains } from './helpers.ts'
import type {
  Db,
  Tx,
  Option,
  NewArea,
  ListQuery,
  ListResult,
  AreaRecord,
  AreasWhere,
  AreasSortColumns,
} from '../types.ts'

/** Reads and writes the areas table. */
export class AreasRepository {
  #db: Db | Tx

  constructor(db: Db | Tx) {
    this.#db = db
  }

  /** The same repository on a transaction. */
  using(tx: Tx) {
    return new AreasRepository(tx)
  }

  async list(query: ListQuery<AreasWhere, AreasSortColumns>): Promise<ListResult<AreaRecord>> {
    const { where, sort, page, perPage } = query
    const conditions = and(
      where.search === undefined || where.search.trim() === ''
        ? undefined
        : or(ilike(areas.name, contains(where.search)), ilike(areas.city, contains(where.search)))
    )

    const [counted] = await this.#db.select({ total: count() }).from(areas).where(conditions)
    const rows = await this.#db
      .select()
      .from(areas)
      .where(conditions)
      .orderBy(
        ...orderFor(sort, { name: areas.name, city: areas.city }, asc(areas.name), asc(areas.id))
      )
      .limit(perPage)
      .offset(offsetFor(page, perPage))

    return { rows, total: counted?.total ?? 0 }
  }

  async find(id: string): Promise<AreaRecord | null> {
    const [row] = await this.#db.select().from(areas).where(eq(areas.id, id))
    return row ?? null
  }

  /** Every locality as picker options, by name. */
  async options(): Promise<Option[]> {
    return this.#db.select({ id: areas.id, name: areas.name }).from(areas).orderBy(asc(areas.name))
  }

  async create(values: NewArea): Promise<AreaRecord> {
    const [row] = await this.#db.insert(areas).values(values).returning()
    return row!
  }

  async update(id: string, values: Partial<NewArea>): Promise<AreaRecord | null> {
    const [row] = await this.#db.update(areas).set(values).where(eq(areas.id, id)).returning()
    return row ?? null
  }

  /** Removes the locality. Fails when properties still point at it. */
  async delete(id: string): Promise<boolean> {
    const rows = await this.#db.delete(areas).where(eq(areas.id, id)).returning({ id: areas.id })
    return rows.length > 0
  }
}
