import { eq, ne, sql, asc, and, lte, gte, desc, count, ilike, isNull, inArray } from 'drizzle-orm'

import { contactFullName } from './contacts_repository.ts'
import { orderFor, offsetFor, contains } from './helpers.ts'
import { areas, agents, contacts, properties, propertyMedia } from '../db/schema/main.ts'
import type {
  Db,
  Tx,
  Option,
  ListQuery,
  ListResult,
  PropertyRow,
  NewProperty,
  PropertyDetail,
  PropertyRecord,
  PropertiesWhere,
  NewPropertyMedia,
  PropertyMediaRecord,
  PropertiesSortColumns,
} from '../types.ts'

/** The search text as the trigram index sees it. */
const searchText = sql<string>`(${properties.reference} || ' ' || ${properties.title} || ' ' || ${properties.addressLine})`

/** The cover photo of a property, or its first media row. */
const coverUrl = sql<string | null>`(
  select ${propertyMedia.url} from ${propertyMedia}
  where ${propertyMedia.propertyId} = ${properties.id}
  order by ${propertyMedia.isCover} desc, ${propertyMedia.position} asc
  limit 1
)`

/** Reads and writes the properties table and its media. */
export class PropertiesRepository {
  #db: Db | Tx

  constructor(db: Db | Tx) {
    this.#db = db
  }

  /** The same repository on a transaction. */
  using(tx: Tx) {
    return new PropertiesRepository(tx)
  }

  async list(
    query: ListQuery<PropertiesWhere, PropertiesSortColumns>
  ): Promise<ListResult<PropertyRow>> {
    const { where, sort, page, perPage } = query
    const search = where.search?.trim()
    const conditions = and(
      where.archived ? undefined : isNull(properties.archivedAt),
      where.status === undefined || where.status.length === 0
        ? undefined
        : inArray(properties.status, where.status),
      where.propertyType === undefined || where.propertyType.length === 0
        ? undefined
        : inArray(properties.propertyType, where.propertyType),
      where.listingType === undefined ? undefined : eq(properties.listingType, where.listingType),
      where.priceMin === undefined ? undefined : gte(properties.price, where.priceMin),
      where.priceMax === undefined ? undefined : lte(properties.price, where.priceMax),
      where.bedroomsMin === undefined ? undefined : gte(properties.bedrooms, where.bedroomsMin),
      where.areaIds === undefined || where.areaIds.length === 0
        ? undefined
        : inArray(properties.areaId, where.areaIds),
      where.listingAgentId === undefined
        ? undefined
        : eq(properties.listingAgentId, where.listingAgentId),
      where.ownerContactId === undefined
        ? undefined
        : eq(properties.ownerContactId, where.ownerContactId),
      search === undefined || search === '' ? undefined : ilike(searchText, contains(search))
    )

    const [counted] = await this.#db.select({ total: count() }).from(properties).where(conditions)
    const rows = await this.#db
      .select({
        property: properties,
        area: { id: areas.id, name: areas.name },
        listingAgent: { id: agents.id, name: agents.name },
        ownerContact: { id: contacts.id, name: contactFullName },
        coverUrl,
      })
      .from(properties)
      .innerJoin(areas, eq(properties.areaId, areas.id))
      .innerJoin(agents, eq(properties.listingAgentId, agents.id))
      .leftJoin(contacts, eq(properties.ownerContactId, contacts.id))
      .where(conditions)
      .orderBy(
        ...orderFor(
          sort,
          {
            reference: properties.reference,
            title: properties.title,
            price: properties.price,
            bedrooms: properties.bedrooms,
            builtAreaSqft: properties.builtAreaSqft,
            status: properties.status,
            listedAt: properties.listedAt,
            createdAt: properties.createdAt,
          },
          desc(properties.createdAt),
          asc(properties.id)
        )
      )
      .limit(perPage)
      .offset(offsetFor(page, perPage))

    return {
      rows: rows.map((row) => ({
        ...row.property,
        area: row.area,
        listingAgent: row.listingAgent,
        ownerContact: row.ownerContact,
        coverUrl: row.coverUrl,
      })),
      total: counted?.total ?? 0,
    }
  }

  async find(id: string): Promise<PropertyDetail | null> {
    const [row] = await this.#db
      .select({
        property: properties,
        area: { id: areas.id, name: areas.name },
        listingAgent: { id: agents.id, name: agents.name },
        ownerContact: { id: contacts.id, name: contactFullName },
        coverUrl,
      })
      .from(properties)
      .innerJoin(areas, eq(properties.areaId, areas.id))
      .innerJoin(agents, eq(properties.listingAgentId, agents.id))
      .leftJoin(contacts, eq(properties.ownerContactId, contacts.id))
      .where(eq(properties.id, id))
    if (row === undefined) return null

    const media = await this.#db
      .select()
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, id))
      .orderBy(desc(propertyMedia.isCover), asc(propertyMedia.position))

    return {
      ...row.property,
      area: row.area,
      listingAgent: row.listingAgent,
      ownerContact: row.ownerContact,
      coverUrl: row.coverUrl,
      media,
    }
  }

  /** The best matches for a picker: reference, title, or address. */
  async search(term: string, limit = 10): Promise<Option[]> {
    return this.#db
      .select({
        id: properties.id,
        name: sql<string>`${properties.reference} || ' · ' || ${properties.title}`,
      })
      .from(properties)
      .where(
        and(
          isNull(properties.archivedAt),
          ne(properties.status, 'withdrawn'),
          term.trim() === '' ? undefined : ilike(searchText, contains(term))
        )
      )
      .orderBy(asc(properties.reference))
      .limit(limit)
  }

  /** The next free reference, `GH-00601` after `GH-00600`. */
  async nextReference(): Promise<string> {
    const [row] = await this.#db
      .select({
        next: sql<number>`coalesce(max(substring(${properties.reference} from 4)::int), 0) + 1`,
      })
      .from(properties)
    return `GH-${String(row?.next ?? 1).padStart(5, '0')}`
  }

  async create(values: NewProperty): Promise<PropertyRecord> {
    const [row] = await this.#db.insert(properties).values(values).returning()
    return row!
  }

  async update(id: string, values: Partial<NewProperty>): Promise<PropertyRecord | null> {
    const [row] = await this.#db
      .update(properties)
      .set(values)
      .where(eq(properties.id, id))
      .returning()
    return row ?? null
  }

  /** Hides the property from lists. Its deals and history stay. */
  async archive(id: string): Promise<boolean> {
    const rows = await this.#db
      .update(properties)
      .set({ archivedAt: new Date() })
      .where(and(eq(properties.id, id), isNull(properties.archivedAt)))
      .returning({ id: properties.id })
    return rows.length > 0
  }

  /** How many properties there are in each status. */
  async countByStatus(): Promise<Map<string, number>> {
    const rows = await this.#db
      .select({ status: properties.status, total: count() })
      .from(properties)
      .where(isNull(properties.archivedAt))
      .groupBy(properties.status)
    return new Map(rows.map((row) => [row.status, row.total]))
  }

  async addMedia(values: NewPropertyMedia[]): Promise<PropertyMediaRecord[]> {
    if (values.length === 0) return []
    return this.#db.insert(propertyMedia).values(values).returning()
  }

  async removeMedia(id: string): Promise<boolean> {
    const rows = await this.#db
      .delete(propertyMedia)
      .where(eq(propertyMedia.id, id))
      .returning({ id: propertyMedia.id })
    return rows.length > 0
  }

  /** Makes one media row the cover and clears the flag on the others. */
  async setCover(propertyId: string, mediaId: string): Promise<void> {
    await this.#db
      .update(propertyMedia)
      .set({ isCover: false })
      .where(eq(propertyMedia.propertyId, propertyId))
    await this.#db
      .update(propertyMedia)
      .set({ isCover: true })
      .where(and(eq(propertyMedia.id, mediaId), eq(propertyMedia.propertyId, propertyId)))
  }

  /** Stores the given order as positions. Rows not in the list keep theirs. */
  async reorderMedia(propertyId: string, mediaIds: string[]): Promise<void> {
    for (const [position, mediaId] of mediaIds.entries()) {
      await this.#db
        .update(propertyMedia)
        .set({ position })
        .where(and(eq(propertyMedia.id, mediaId), eq(propertyMedia.propertyId, propertyId)))
    }
  }
}
