import { eq, ne, or, lt, sql, asc, and, gte, count, ilike, inArray } from 'drizzle-orm'

import { contactFullName } from './contacts_repository.ts'
import { orderFor, offsetFor, contains } from './helpers.ts'
import { deals, agents, contacts, viewings, properties } from '../db/schema/main.ts'
import type {
  Db,
  Tx,
  ListQuery,
  ListResult,
  NewViewing,
  ViewingRow,
  ViewingsWhere,
  ViewingRecord,
  ViewingsSortColumns,
} from '../types.ts'

/** Reads and writes the viewings table. */
export class ViewingsRepository {
  #db: Db | Tx

  constructor(db: Db | Tx) {
    this.#db = db
  }

  /** The same repository on a transaction. */
  using(tx: Tx) {
    return new ViewingsRepository(tx)
  }

  async list(
    query: ListQuery<ViewingsWhere, ViewingsSortColumns>
  ): Promise<ListResult<ViewingRow>> {
    const { where, sort, page, perPage } = query
    const search = where.search?.trim()
    const conditions = and(
      where.status === undefined || where.status.length === 0
        ? undefined
        : inArray(viewings.status, where.status),
      where.agentId === undefined ? undefined : eq(viewings.agentId, where.agentId),
      where.propertyId === undefined ? undefined : eq(viewings.propertyId, where.propertyId),
      where.contactId === undefined ? undefined : eq(viewings.contactId, where.contactId),
      where.dealId === undefined ? undefined : eq(viewings.dealId, where.dealId),
      where.from === undefined ? undefined : gte(viewings.scheduledAt, where.from),
      where.to === undefined ? undefined : lt(viewings.scheduledAt, where.to),
      search === undefined || search === ''
        ? undefined
        : or(
            ilike(properties.title, contains(search)),
            ilike(properties.reference, contains(search)),
            ilike(contactFullName, contains(search))
          )
    )

    const [counted] = await this.#db
      .select({ total: count() })
      .from(viewings)
      .innerJoin(properties, eq(viewings.propertyId, properties.id))
      .innerJoin(contacts, eq(viewings.contactId, contacts.id))
      .where(conditions)

    const rows = await this.#select()
      .where(conditions)
      .orderBy(
        ...orderFor(
          sort,
          {
            scheduledAt: viewings.scheduledAt,
            status: viewings.status,
            property: properties.title,
            contact: contactFullName,
          },
          asc(viewings.scheduledAt),
          asc(viewings.id)
        )
      )
      .limit(perPage)
      .offset(offsetFor(page, perPage))

    return { rows: rows.map(toRow), total: counted?.total ?? 0 }
  }

  async find(id: string): Promise<ViewingRow | null> {
    const [row] = await this.#select().where(eq(viewings.id, id))
    return row === undefined ? null : toRow(row)
  }

  /**
   * The scheduled viewings of an agent that overlap a time slot. A viewing
   * being moved passes its own id, so it does not conflict with itself.
   */
  async conflicts(
    agentId: string,
    scheduledAt: Date,
    durationMinutes: number,
    exceptViewingId?: string
  ): Promise<ViewingRow[]> {
    const start = scheduledAt
    const end = new Date(scheduledAt.getTime() + durationMinutes * 60_000)
    const viewingEnd = sql`${viewings.scheduledAt} + make_interval(mins => ${viewings.durationMinutes})`

    const rows = await this.#select().where(
      and(
        eq(viewings.agentId, agentId),
        eq(viewings.status, 'scheduled'),
        lt(viewings.scheduledAt, end),
        sql`${viewingEnd} > ${start}`,
        exceptViewingId === undefined ? undefined : ne(viewings.id, exceptViewingId)
      )
    )
    return rows.map(toRow)
  }

  async create(values: NewViewing): Promise<ViewingRecord> {
    const [row] = await this.#db.insert(viewings).values(values).returning()
    return row!
  }

  async update(id: string, values: Partial<NewViewing>): Promise<ViewingRecord | null> {
    const [row] = await this.#db.update(viewings).set(values).where(eq(viewings.id, id)).returning()
    return row ?? null
  }

  /** How many viewings are scheduled in a time range, for one agent or all. */
  async countScheduled(from: Date, to: Date, agentId?: string): Promise<number> {
    const [row] = await this.#db
      .select({ total: count() })
      .from(viewings)
      .where(
        and(
          eq(viewings.status, 'scheduled'),
          gte(viewings.scheduledAt, from),
          lt(viewings.scheduledAt, to),
          agentId === undefined ? undefined : eq(viewings.agentId, agentId)
        )
      )
    return row?.total ?? 0
  }

  #select() {
    return this.#db
      .select({
        viewing: viewings,
        property: {
          id: properties.id,
          reference: properties.reference,
          title: properties.title,
          listingType: properties.listingType,
          price: properties.price,
          addressLine: properties.addressLine,
        },
        contact: { id: contacts.id, name: contactFullName, phone: contacts.phone },
        agent: { id: agents.id, name: agents.name },
        deal: { id: deals.id, reference: deals.reference },
      })
      .from(viewings)
      .innerJoin(properties, eq(viewings.propertyId, properties.id))
      .innerJoin(contacts, eq(viewings.contactId, contacts.id))
      .innerJoin(agents, eq(viewings.agentId, agents.id))
      .leftJoin(deals, eq(viewings.dealId, deals.id))
      .$dynamic()
  }
}

function toRow(row: {
  viewing: ViewingRecord
  property: ViewingRow['property']
  contact: ViewingRow['contact']
  agent: ViewingRow['agent']
  deal: ViewingRow['deal']
}): ViewingRow {
  return {
    ...row.viewing,
    property: row.property,
    contact: row.contact,
    agent: row.agent,
    deal: row.deal,
  }
}
