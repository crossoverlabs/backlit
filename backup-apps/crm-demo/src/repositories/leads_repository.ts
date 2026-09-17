import {
  eq,
  or,
  lt,
  gt,
  sql,
  asc,
  and,
  lte,
  gte,
  desc,
  count,
  ilike,
  isNull,
  inArray,
} from 'drizzle-orm'

import { contactFullName } from './contacts_repository.ts'
import { orderFor, offsetFor, contains } from './helpers.ts'
import {
  areas,
  leads,
  agents,
  contacts,
  properties,
  preferredLeadAreas,
} from '../db/schema/main.ts'
import type {
  Db,
  Tx,
  Option,
  LeadRow,
  NewLead,
  ListQuery,
  LeadRecord,
  LeadsWhere,
  ListResult,
  LeadsSortColumns,
} from '../types.ts'

/** Reads and writes the leads table and the preferred areas pivot. */
export class LeadsRepository {
  #db: Db | Tx

  constructor(db: Db | Tx) {
    this.#db = db
  }

  /** The same repository on a transaction. */
  using(tx: Tx) {
    return new LeadsRepository(tx)
  }

  async list(query: ListQuery<LeadsWhere, LeadsSortColumns>): Promise<ListResult<LeadRow>> {
    const { where, sort, page, perPage } = query
    const search = where.search?.trim()
    const covers = where.budgetCovers
    const conditions = and(
      where.archived ? undefined : isNull(leads.archivedAt),
      where.status === undefined || where.status.length === 0
        ? undefined
        : inArray(leads.status, where.status),
      where.intent === undefined || where.intent.length === 0
        ? undefined
        : inArray(leads.intent, where.intent),
      where.source === undefined || where.source.length === 0
        ? undefined
        : inArray(leads.source, where.source),
      where.propertyType === undefined || where.propertyType.length === 0
        ? undefined
        : inArray(leads.propertyType, where.propertyType),
      where.assignedAgentId === undefined
        ? undefined
        : eq(leads.assignedAgentId, where.assignedAgentId),
      where.unassigned ? isNull(leads.assignedAgentId) : undefined,
      where.createdFrom === undefined ? undefined : gte(leads.createdAt, where.createdFrom),
      where.createdTo === undefined ? undefined : lt(leads.createdAt, where.createdTo),
      where.budgetMin === undefined
        ? undefined
        : or(isNull(leads.budgetMax), gte(leads.budgetMax, where.budgetMin)),
      where.budgetMax === undefined
        ? undefined
        : or(isNull(leads.budgetMin), lte(leads.budgetMin, where.budgetMax)),
      where.bedroomsMax === undefined
        ? undefined
        : or(isNull(leads.bedroomsMin), lte(leads.bedroomsMin, where.bedroomsMax)),
      covers === undefined
        ? undefined
        : and(
            or(
              isNull(leads.budgetMin),
              lte(leads.budgetMin, covers.price * (1 + covers.tolerance))
            ),
            or(isNull(leads.budgetMax), gte(leads.budgetMax, covers.price * (1 - covers.tolerance)))
          ),
      where.areaIds === undefined || where.areaIds.length === 0
        ? undefined
        : sql`exists (
            select 1 from ${preferredLeadAreas}
            where ${preferredLeadAreas.leadId} = ${leads.id}
              and ${inArray(preferredLeadAreas.areaId, where.areaIds)}
          )`,
      search === undefined || search === ''
        ? undefined
        : or(ilike(contactFullName, contains(search)), ilike(contacts.phone, contains(search)))
    )

    const [counted] = await this.#db
      .select({ total: count() })
      .from(leads)
      .innerJoin(contacts, eq(leads.contactId, contacts.id))
      .where(conditions)

    const rows = await this.#db
      .select({
        lead: leads,
        contact: { id: contacts.id, name: contactFullName, phone: contacts.phone },
        assignedAgent: { id: agents.id, name: agents.name },
        property: { id: properties.id, reference: properties.reference, title: properties.title },
      })
      .from(leads)
      .innerJoin(contacts, eq(leads.contactId, contacts.id))
      .leftJoin(agents, eq(leads.assignedAgentId, agents.id))
      .leftJoin(properties, eq(leads.propertyId, properties.id))
      .where(conditions)
      .orderBy(
        ...orderFor(
          sort,
          {
            createdAt: leads.createdAt,
            status: leads.status,
            intent: leads.intent,
            budgetMax: leads.budgetMax,
            contact: contactFullName,
          },
          desc(leads.createdAt),
          asc(leads.id)
        )
      )
      .limit(perPage)
      .offset(offsetFor(page, perPage))

    const areasByLead = await this.#areasFor(rows.map((row) => row.lead.id))

    return {
      rows: rows.map((row) => ({
        ...row.lead,
        contact: row.contact,
        assignedAgent: row.assignedAgent,
        property: row.property,
        preferredAreas: areasByLead.get(row.lead.id) ?? [],
      })),
      total: counted?.total ?? 0,
    }
  }

  async find(id: string): Promise<LeadRow | null> {
    const [row] = await this.#db
      .select({
        lead: leads,
        contact: { id: contacts.id, name: contactFullName, phone: contacts.phone },
        assignedAgent: { id: agents.id, name: agents.name },
        property: { id: properties.id, reference: properties.reference, title: properties.title },
      })
      .from(leads)
      .innerJoin(contacts, eq(leads.contactId, contacts.id))
      .leftJoin(agents, eq(leads.assignedAgentId, agents.id))
      .leftJoin(properties, eq(leads.propertyId, properties.id))
      .where(eq(leads.id, id))
    if (row === undefined) return null

    const areasByLead = await this.#areasFor([id])
    return {
      ...row.lead,
      contact: row.contact,
      assignedAgent: row.assignedAgent,
      property: row.property,
      preferredAreas: areasByLead.get(id) ?? [],
    }
  }

  async create(values: NewLead, areaIds: string[] = []): Promise<LeadRecord> {
    const [row] = await this.#db.insert(leads).values(values).returning()
    await this.setPreferredAreas(row!.id, areaIds)
    return row!
  }

  async update(
    id: string,
    values: Partial<NewLead>,
    areaIds?: string[]
  ): Promise<LeadRecord | null> {
    const [row] = await this.#db.update(leads).set(values).where(eq(leads.id, id)).returning()
    if (row === undefined) return null
    if (areaIds !== undefined) await this.setPreferredAreas(id, areaIds)
    return row
  }

  /** Replaces the preferred areas of a lead. */
  async setPreferredAreas(leadId: string, areaIds: string[]): Promise<void> {
    await this.#db.delete(preferredLeadAreas).where(eq(preferredLeadAreas.leadId, leadId))
    if (areaIds.length > 0) {
      await this.#db
        .insert(preferredLeadAreas)
        .values(areaIds.map((areaId) => ({ leadId, areaId })))
    }
  }

  /** Hides the lead from lists. Its history stays. */
  async archive(id: string): Promise<boolean> {
    const rows = await this.#db
      .update(leads)
      .set({ archivedAt: new Date() })
      .where(and(eq(leads.id, id), isNull(leads.archivedAt)))
      .returning({ id: leads.id })
    return rows.length > 0
  }

  /** How many open leads there are in each status, for leads created since a date. */
  async countByStatus(since?: Date): Promise<Map<string, number>> {
    const rows = await this.#db
      .select({ status: leads.status, total: count() })
      .from(leads)
      .where(
        and(isNull(leads.archivedAt), since === undefined ? undefined : gt(leads.createdAt, since))
      )
      .groupBy(leads.status)
    return new Map(rows.map((row) => [row.status, row.total]))
  }

  /** How many leads each source brought since a date. */
  async countBySource(since: Date): Promise<Map<string, number>> {
    const rows = await this.#db
      .select({ source: leads.source, total: count() })
      .from(leads)
      .where(and(isNull(leads.archivedAt), gt(leads.createdAt, since)))
      .groupBy(leads.source)
    return new Map(rows.map((row) => [row.source, row.total]))
  }

  /** The preferred areas of each lead in the list, in one query. */
  async #areasFor(leadIds: string[]) {
    const byLead = new Map<string, Option[]>()
    if (leadIds.length === 0) return byLead

    const rows = await this.#db
      .select({ leadId: preferredLeadAreas.leadId, id: areas.id, name: areas.name })
      .from(preferredLeadAreas)
      .innerJoin(areas, eq(preferredLeadAreas.areaId, areas.id))
      .where(inArray(preferredLeadAreas.leadId, leadIds))
      .orderBy(asc(areas.name))

    for (const row of rows) {
      const list = byLead.get(row.leadId) ?? []
      list.push({ id: row.id, name: row.name })
      byLead.set(row.leadId, list)
    }
    return byLead
  }
}
