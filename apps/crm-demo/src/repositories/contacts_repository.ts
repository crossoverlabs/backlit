import { eq, or, sql, asc, and, desc, count, ilike, inArray, isNull } from 'drizzle-orm'

import { orderFor, offsetFor, contains } from './helpers.ts'
import { tags, agents, contacts, contactTags } from '../db/schema/main.ts'
import type {
  Db,
  Tx,
  ContactRow,
  ListQuery,
  ListResult,
  NewContact,
  ContactsWhere,
  ContactRecord,
  ContactsSortColumns,
} from '../types.ts'

/**
 * The full name as the search index sees it. A search and a sort use this
 * same expression, so Postgres can use the trigram index. Other
 * repositories that join contacts use it too.
 */
export const contactFullName = sql<string>`(${contacts.firstName} || ' ' || coalesce(${contacts.lastName}, ''))`

const fullName = contactFullName

/** Reads and writes the contacts table and its tags. */
export class ContactsRepository {
  #db: Db | Tx

  constructor(db: Db | Tx) {
    this.#db = db
  }

  /** The same repository on a transaction. */
  using(tx: Tx) {
    return new ContactsRepository(tx)
  }

  async list(
    query: ListQuery<ContactsWhere, ContactsSortColumns>
  ): Promise<ListResult<ContactRow>> {
    const { where, sort, page, perPage } = query
    const search = where.search?.trim()
    const conditions = and(
      where.archived ? undefined : isNull(contacts.archivedAt),
      where.kind === undefined ? undefined : eq(contacts.kind, where.kind),
      where.source === undefined ? undefined : eq(contacts.source, where.source),
      where.ownerAgentId === undefined ? undefined : eq(contacts.ownerAgentId, where.ownerAgentId),
      search === undefined || search === ''
        ? undefined
        : or(
            ilike(fullName, contains(search)),
            ilike(contacts.phone, contains(search)),
            ilike(sql`${contacts.email}::text`, contains(search))
          ),
      where.tagIds === undefined || where.tagIds.length === 0
        ? undefined
        : sql`(
            select count(*) from ${contactTags}
            where ${contactTags.contactId} = ${contacts.id}
              and ${inArray(contactTags.tagId, where.tagIds)}
          ) = ${where.tagIds.length}`
    )

    const [counted] = await this.#db.select({ total: count() }).from(contacts).where(conditions)
    const rows = await this.#db
      .select({
        contact: contacts,
        fullName,
        ownerAgent: { id: agents.id, name: agents.name },
      })
      .from(contacts)
      .leftJoin(agents, eq(contacts.ownerAgentId, agents.id))
      .where(conditions)
      .orderBy(
        ...orderFor(
          sort,
          {
            fullName,
            phone: contacts.phone,
            email: contacts.email,
            createdAt: contacts.createdAt,
          },
          desc(contacts.createdAt),
          asc(contacts.id)
        )
      )
      .limit(perPage)
      .offset(offsetFor(page, perPage))

    const tagsByContact = await this.#tagsFor(rows.map((row) => row.contact.id))

    return {
      rows: rows.map((row) => ({
        ...row.contact,
        fullName: row.contact.companyName ?? row.fullName,
        ownerAgent: row.ownerAgent,
        tags: tagsByContact.get(row.contact.id) ?? [],
      })),
      total: counted?.total ?? 0,
    }
  }

  async find(id: string): Promise<ContactRow | null> {
    const [row] = await this.#db
      .select({
        contact: contacts,
        fullName,
        ownerAgent: { id: agents.id, name: agents.name },
      })
      .from(contacts)
      .leftJoin(agents, eq(contacts.ownerAgentId, agents.id))
      .where(eq(contacts.id, id))
    if (row === undefined) return null

    const tagsByContact = await this.#tagsFor([id])
    return {
      ...row.contact,
      fullName: row.contact.companyName ?? row.fullName,
      ownerAgent: row.ownerAgent,
      tags: tagsByContact.get(id) ?? [],
    }
  }

  /** The best matches for a picker: name, phone, or email. */
  async search(term: string, limit = 10): Promise<{ id: string; name: string; phone: string }[]> {
    const pattern = contains(term)
    return this.#db
      .select({ id: contacts.id, name: fullName, phone: contacts.phone })
      .from(contacts)
      .where(
        and(
          isNull(contacts.archivedAt),
          term.trim() === ''
            ? undefined
            : or(
                ilike(fullName, pattern),
                ilike(contacts.companyName, pattern),
                ilike(contacts.phone, pattern),
                ilike(sql`${contacts.email}::text`, pattern)
              )
        )
      )
      .orderBy(asc(fullName))
      .limit(limit)
  }

  async create(values: NewContact, tagIds: string[] = []): Promise<ContactRecord> {
    const [row] = await this.#db.insert(contacts).values(values).returning()
    await this.setTags(row!.id, tagIds)
    return row!
  }

  async update(
    id: string,
    values: Partial<NewContact>,
    tagIds?: string[]
  ): Promise<ContactRecord | null> {
    const [row] = await this.#db.update(contacts).set(values).where(eq(contacts.id, id)).returning()
    if (row === undefined) return null
    if (tagIds !== undefined) await this.setTags(id, tagIds)
    return row
  }

  /** Replaces the tags on a contact. */
  async setTags(contactId: string, tagIds: string[]): Promise<void> {
    await this.#db.delete(contactTags).where(eq(contactTags.contactId, contactId))
    if (tagIds.length > 0) {
      await this.#db.insert(contactTags).values(tagIds.map((tagId) => ({ contactId, tagId })))
    }
  }

  /** Hides the contact from lists. Its deals and history stay. */
  async archive(id: string): Promise<boolean> {
    const rows = await this.#db
      .update(contacts)
      .set({ archivedAt: new Date() })
      .where(and(eq(contacts.id, id), isNull(contacts.archivedAt)))
      .returning({ id: contacts.id })
    return rows.length > 0
  }

  async restore(id: string): Promise<boolean> {
    const rows = await this.#db
      .update(contacts)
      .set({ archivedAt: null })
      .where(eq(contacts.id, id))
      .returning({ id: contacts.id })
    return rows.length > 0
  }

  /** The tags of each contact in the list, in one query. */
  async #tagsFor(contactIds: string[]) {
    const byContact = new Map<string, (typeof tags.$inferSelect)[]>()
    if (contactIds.length === 0) return byContact

    const rows = await this.#db
      .select({ contactId: contactTags.contactId, tag: tags })
      .from(contactTags)
      .innerJoin(tags, eq(contactTags.tagId, tags.id))
      .where(inArray(contactTags.contactId, contactIds))
      .orderBy(asc(tags.name))

    for (const row of rows) {
      const list = byContact.get(row.contactId) ?? []
      list.push(row.tag)
      byContact.set(row.contactId, list)
    }
    return byContact
  }
}
