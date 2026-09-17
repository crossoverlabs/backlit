import { eq, lt, asc, and, gte, desc, count, inArray } from 'drizzle-orm'
import type { AnyPgColumn } from 'drizzle-orm/pg-core'

import { orderFor, offsetFor } from './helpers.ts'
import { agents, activities } from '../db/schema/main.ts'
import type {
  Db,
  Tx,
  Subject,
  ListQuery,
  ListResult,
  ActivityRow,
  NewActivity,
  ActivityRecord,
  ActivitiesWhere,
  ActivitiesSortColumns,
} from '../types.ts'

/** The condition that selects the activities or tasks of one subject. */
export function subjectCondition(
  table: {
    contactId: AnyPgColumn
    leadId: AnyPgColumn
    propertyId: AnyPgColumn
    dealId: AnyPgColumn
  },
  subject: Subject
) {
  if ('contactId' in subject) return eq(table.contactId, subject.contactId)
  if ('leadId' in subject) return eq(table.leadId, subject.leadId)
  if ('propertyId' in subject) return eq(table.propertyId, subject.propertyId)
  return eq(table.dealId, subject.dealId)
}

/** Reads and writes the activities table. */
export class ActivitiesRepository {
  #db: Db | Tx

  constructor(db: Db | Tx) {
    this.#db = db
  }

  /** The same repository on a transaction. */
  using(tx: Tx) {
    return new ActivitiesRepository(tx)
  }

  async list(
    query: ListQuery<ActivitiesWhere, ActivitiesSortColumns>
  ): Promise<ListResult<ActivityRow>> {
    const { where, sort, page, perPage } = query
    const conditions = and(
      where.subject === undefined ? undefined : subjectCondition(activities, where.subject),
      where.kind === undefined || where.kind.length === 0
        ? undefined
        : inArray(activities.kind, where.kind),
      where.agentId === undefined ? undefined : eq(activities.agentId, where.agentId),
      where.from === undefined ? undefined : gte(activities.occurredAt, where.from),
      where.to === undefined ? undefined : lt(activities.occurredAt, where.to)
    )

    const [counted] = await this.#db.select({ total: count() }).from(activities).where(conditions)
    const rows = await this.#db
      .select({ activity: activities, agent: { id: agents.id, name: agents.name } })
      .from(activities)
      .innerJoin(agents, eq(activities.agentId, agents.id))
      .where(conditions)
      .orderBy(
        ...orderFor(
          sort,
          { occurredAt: activities.occurredAt },
          desc(activities.occurredAt),
          asc(activities.id)
        )
      )
      .limit(perPage)
      .offset(offsetFor(page, perPage))

    return {
      rows: rows.map((row) => ({ ...row.activity, agent: row.agent })),
      total: counted?.total ?? 0,
    }
  }

  async create(values: NewActivity): Promise<ActivityRecord> {
    const [row] = await this.#db.insert(activities).values(values).returning()
    return row!
  }

  async delete(id: string): Promise<boolean> {
    const rows = await this.#db
      .delete(activities)
      .where(eq(activities.id, id))
      .returning({ id: activities.id })
    return rows.length > 0
  }
}
