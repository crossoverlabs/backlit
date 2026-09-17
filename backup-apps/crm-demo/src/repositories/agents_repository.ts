import { or, eq, and, asc, count, ilike } from 'drizzle-orm'

import { agents } from '../db/schema/main.ts'
import { orderFor, offsetFor, contains } from './helpers.ts'
import type {
  Db,
  Tx,
  NewAgent,
  ListQuery,
  ListResult,
  AgentsWhere,
  AgentRecord,
  AgentsSortColumns,
} from '../types.ts'

/** Reads and writes the agents table. */
export class AgentsRepository {
  #db: Db | Tx

  constructor(db: Db | Tx) {
    this.#db = db
  }

  /** The same repository on a transaction. */
  using(tx: Tx) {
    return new AgentsRepository(tx)
  }

  async list(query: ListQuery<AgentsWhere, AgentsSortColumns>): Promise<ListResult<AgentRecord>> {
    const { where, sort, page, perPage } = query
    const conditions = and(
      where.active === undefined ? undefined : eq(agents.active, where.active),
      where.role === undefined ? undefined : eq(agents.role, where.role),
      where.search === undefined || where.search.trim() === ''
        ? undefined
        : or(
            ilike(agents.name, contains(where.search)),
            ilike(agents.email, contains(where.search))
          )
    )

    const [counted] = await this.#db.select({ total: count() }).from(agents).where(conditions)
    const rows = await this.#db
      .select()
      .from(agents)
      .where(conditions)
      .orderBy(
        ...orderFor(
          sort,
          {
            name: agents.name,
            email: agents.email,
            role: agents.role,
            createdAt: agents.createdAt,
          },
          asc(agents.name),
          asc(agents.id)
        )
      )
      .limit(perPage)
      .offset(offsetFor(page, perPage))

    return { rows, total: counted?.total ?? 0 }
  }

  async find(id: string): Promise<AgentRecord | null> {
    const [row] = await this.#db.select().from(agents).where(eq(agents.id, id))
    return row ?? null
  }

  async findByEmail(email: string): Promise<AgentRecord | null> {
    const [row] = await this.#db.select().from(agents).where(eq(agents.email, email))
    return row ?? null
  }

  /** The active agents as picker options, by name. */
  async options(): Promise<{ id: string; name: string }[]> {
    return this.#db
      .select({ id: agents.id, name: agents.name })
      .from(agents)
      .where(eq(agents.active, true))
      .orderBy(asc(agents.name))
  }

  async create(values: NewAgent): Promise<AgentRecord> {
    const [row] = await this.#db.insert(agents).values(values).returning()
    return row!
  }

  async update(id: string, values: Partial<NewAgent>): Promise<AgentRecord | null> {
    const [row] = await this.#db.update(agents).set(values).where(eq(agents.id, id)).returning()
    return row ?? null
  }

  /** Removes the agent. Fails when records still point at it. */
  async delete(id: string): Promise<boolean> {
    const rows = await this.#db.delete(agents).where(eq(agents.id, id)).returning({ id: agents.id })
    return rows.length > 0
  }
}
