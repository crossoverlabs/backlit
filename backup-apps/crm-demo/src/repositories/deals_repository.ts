import { eq, ne, or, lt, sql, sum, asc, and, gte, desc, count, ilike, inArray } from 'drizzle-orm'

import { contactFullName } from './contacts_repository.ts'
import { orderFor, offsetFor, contains } from './helpers.ts'
import {
  deals,
  agents,
  offers,
  contacts,
  properties,
  dealParties,
  lostReasons,
} from '../db/schema/main.ts'
import type {
  Db,
  Tx,
  DealRow,
  NewDeal,
  NewOffer,
  ListQuery,
  DealsWhere,
  DealDetail,
  DealRecord,
  ListResult,
  StageTotal,
  OfferRecord,
  DealPartyRow,
  DealPartyRecord,
  DealsSortColumns,
} from '../types.ts'

/** The stages of a deal still in play. */
const openStages = ['inquiry', 'viewing', 'offer', 'negotiation', 'agreement'] as const

/** Reads and writes the deals table with its parties and offers. */
export class DealsRepository {
  #db: Db | Tx

  constructor(db: Db | Tx) {
    this.#db = db
  }

  /** The same repository on a transaction. */
  using(tx: Tx) {
    return new DealsRepository(tx)
  }

  async list(query: ListQuery<DealsWhere, DealsSortColumns>): Promise<ListResult<DealRow>> {
    const { where, sort, page, perPage } = query
    const search = where.search?.trim()
    const conditions = and(
      where.stage === undefined || where.stage.length === 0
        ? undefined
        : inArray(deals.stage, where.stage),
      where.agentId === undefined ? undefined : eq(deals.agentId, where.agentId),
      where.propertyId === undefined ? undefined : eq(deals.propertyId, where.propertyId),
      where.contactId === undefined ? undefined : eq(deals.contactId, where.contactId),
      where.expectedCloseFrom === undefined
        ? undefined
        : gte(deals.expectedCloseOn, where.expectedCloseFrom.toISOString().slice(0, 10)),
      where.expectedCloseTo === undefined
        ? undefined
        : lt(deals.expectedCloseOn, where.expectedCloseTo.toISOString().slice(0, 10)),
      where.closedFrom === undefined
        ? undefined
        : gte(deals.closedOn, where.closedFrom.toISOString().slice(0, 10)),
      where.closedTo === undefined
        ? undefined
        : lt(deals.closedOn, where.closedTo.toISOString().slice(0, 10)),
      search === undefined || search === ''
        ? undefined
        : or(
            ilike(deals.reference, contains(search)),
            ilike(contactFullName, contains(search)),
            ilike(properties.title, contains(search))
          )
    )

    const [counted] = await this.#db
      .select({ total: count() })
      .from(deals)
      .innerJoin(properties, eq(deals.propertyId, properties.id))
      .innerJoin(contacts, eq(deals.contactId, contacts.id))
      .where(conditions)

    const rows = await this.#select()
      .where(conditions)
      .orderBy(
        ...orderFor(
          sort,
          {
            reference: deals.reference,
            stage: deals.stage,
            agreedPrice: deals.agreedPrice,
            expectedCloseOn: deals.expectedCloseOn,
            stageChangedAt: deals.stageChangedAt,
            createdAt: deals.createdAt,
            contact: contactFullName,
            property: properties.title,
          },
          desc(deals.stageChangedAt),
          asc(deals.id)
        )
      )
      .limit(perPage)
      .offset(offsetFor(page, perPage))

    return { rows: rows.map(toRow), total: counted?.total ?? 0 }
  }

  async find(id: string): Promise<DealDetail | null> {
    const [row] = await this.#select().where(eq(deals.id, id))
    if (row === undefined) return null

    return { ...toRow(row), parties: await this.partiesFor(id), offers: await this.offersFor(id) }
  }

  /** The open deal of one contact on one property, if any. */
  async findOpen(propertyId: string, contactId: string): Promise<DealRecord | null> {
    const [row] = await this.#db
      .select()
      .from(deals)
      .where(
        and(
          eq(deals.propertyId, propertyId),
          eq(deals.contactId, contactId),
          ne(deals.stage, 'closed_lost')
        )
      )
    return row ?? null
  }

  /** The other deals still open on a property. */
  async openOnProperty(propertyId: string, exceptDealId?: string): Promise<DealRecord[]> {
    return this.#db
      .select()
      .from(deals)
      .where(
        and(
          eq(deals.propertyId, propertyId),
          inArray(deals.stage, [...openStages]),
          exceptDealId === undefined ? undefined : ne(deals.id, exceptDealId)
        )
      )
  }

  /** The next free reference, `DL-00401` after `DL-00400`. */
  async nextReference(): Promise<string> {
    const [row] = await this.#db
      .select({
        next: sql<number>`coalesce(max(substring(${deals.reference} from 4)::int), 0) + 1`,
      })
      .from(deals)
    return `DL-${String(row?.next ?? 1).padStart(5, '0')}`
  }

  async create(values: NewDeal): Promise<DealRecord> {
    const [row] = await this.#db.insert(deals).values(values).returning()
    return row!
  }

  async update(id: string, values: Partial<NewDeal>): Promise<DealRecord | null> {
    const [row] = await this.#db.update(deals).set(values).where(eq(deals.id, id)).returning()
    return row ?? null
  }

  async partiesFor(dealId: string): Promise<DealPartyRow[]> {
    const rows = await this.#db
      .select({
        party: dealParties,
        contact: { id: contacts.id, name: contactFullName, phone: contacts.phone },
      })
      .from(dealParties)
      .innerJoin(contacts, eq(dealParties.contactId, contacts.id))
      .where(eq(dealParties.dealId, dealId))
      .orderBy(asc(dealParties.role))
    return rows.map((row) => ({ ...row.party, contact: row.contact }))
  }

  async addParty(values: Omit<DealPartyRecord, 'id'>): Promise<DealPartyRecord> {
    const [row] = await this.#db.insert(dealParties).values(values).returning()
    return row!
  }

  async removeParty(id: string): Promise<boolean> {
    const rows = await this.#db
      .delete(dealParties)
      .where(eq(dealParties.id, id))
      .returning({ id: dealParties.id })
    return rows.length > 0
  }

  /** The offers on a deal, newest first. */
  async offersFor(dealId: string): Promise<OfferRecord[]> {
    return this.#db
      .select()
      .from(offers)
      .where(eq(offers.dealId, dealId))
      .orderBy(desc(offers.submittedAt))
  }

  async findOffer(id: string): Promise<OfferRecord | null> {
    const [row] = await this.#db.select().from(offers).where(eq(offers.id, id))
    return row ?? null
  }

  async addOffer(values: NewOffer): Promise<OfferRecord> {
    const [row] = await this.#db.insert(offers).values(values).returning()
    return row!
  }

  async updateOffer(id: string, values: Partial<NewOffer>): Promise<OfferRecord | null> {
    const [row] = await this.#db.update(offers).set(values).where(eq(offers.id, id)).returning()
    return row ?? null
  }

  /** Rejects every offer on a deal that is still submitted or countered, except one. */
  async rejectOpenOffers(dealId: string, exceptOfferId: string, at: Date): Promise<void> {
    await this.#db
      .update(offers)
      .set({ status: 'rejected', respondedAt: at })
      .where(
        and(
          eq(offers.dealId, dealId),
          ne(offers.id, exceptOfferId),
          inArray(offers.status, ['submitted', 'countered'])
        )
      )
  }

  /** The open pipeline: how many deals sit in each stage and what they are worth. */
  async pipeline(agentId?: string): Promise<StageTotal[]> {
    const value = sql<number>`coalesce(sum(coalesce(${deals.agreedPrice}, ${properties.price})), 0)::float`
    const rows = await this.#db
      .select({ stage: deals.stage, count: count(), value })
      .from(deals)
      .innerJoin(properties, eq(deals.propertyId, properties.id))
      .where(
        and(
          inArray(deals.stage, [...openStages]),
          agentId === undefined ? undefined : eq(deals.agentId, agentId)
        )
      )
      .groupBy(deals.stage)

    return openStages.map((stage) => {
      const row = rows.find((candidate) => candidate.stage === stage)
      return { stage, count: row?.count ?? 0, value: row?.value ?? 0 }
    })
  }

  /** Deals closed as won since a date: how many and the commission they earned. */
  async wonSince(since: Date, agentId?: string): Promise<{ count: number; commission: number }> {
    const [row] = await this.#db
      .select({ count: count(), commission: sum(deals.commissionAmount) })
      .from(deals)
      .where(
        and(
          eq(deals.stage, 'closed_won'),
          gte(deals.closedOn, since.toISOString().slice(0, 10)),
          agentId === undefined ? undefined : eq(deals.agentId, agentId)
        )
      )
    return { count: row?.count ?? 0, commission: Number(row?.commission ?? 0) }
  }

  #select() {
    return this.#db
      .select({
        deal: deals,
        property: {
          id: properties.id,
          reference: properties.reference,
          title: properties.title,
          listingType: properties.listingType,
          price: properties.price,
        },
        contact: { id: contacts.id, name: contactFullName, phone: contacts.phone },
        agent: { id: agents.id, name: agents.name },
        lostReason: { id: lostReasons.id, name: lostReasons.label },
      })
      .from(deals)
      .innerJoin(properties, eq(deals.propertyId, properties.id))
      .innerJoin(contacts, eq(deals.contactId, contacts.id))
      .innerJoin(agents, eq(deals.agentId, agents.id))
      .leftJoin(lostReasons, eq(deals.lostReasonId, lostReasons.id))
      .$dynamic()
  }
}

function toRow(row: {
  deal: DealRecord
  property: DealRow['property']
  contact: DealRow['contact']
  agent: DealRow['agent']
  lostReason: DealRow['lostReason']
}): DealRow {
  return {
    ...row.deal,
    property: row.property,
    contact: row.contact,
    agent: row.agent,
    lostReason: row.lostReason,
  }
}
