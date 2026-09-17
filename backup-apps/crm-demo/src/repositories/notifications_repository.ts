import { eq, and, asc, desc, count, isNull, inArray } from 'drizzle-orm'

import { orderFor, offsetFor } from './helpers.ts'
import { contactFullName } from './contacts_repository.ts'
import {
  deals,
  leads,
  tasks,
  agents,
  contacts,
  viewings,
  properties,
  notifications,
} from '../db/schema/main.ts'
import type {
  Db,
  Tx,
  ListQuery,
  ListResult,
  NewNotification,
  NotificationRow,
  NotificationActor,
  NotificationRecord,
  NotificationsWhere,
  NotificationSubject,
  NotificationsSortColumns,
} from '../types.ts'

/** The ids of one type, in one array, for one `in` query. */
function idsOf<Kind extends string>(
  rows: { type: Kind; id: string | null }[],
  kind: Kind
): string[] {
  return [
    ...new Set(rows.filter((row) => row.type === kind && row.id !== null).map((row) => row.id!)),
  ]
}

/** Reads and writes the notifications table. */
export class NotificationsRepository {
  #db: Db | Tx

  constructor(db: Db | Tx) {
    this.#db = db
  }

  /** The same repository on a transaction. */
  using(tx: Tx) {
    return new NotificationsRepository(tx)
  }

  /**
   * One page of an agent's notifications, newest first, with each actor and
   * subject resolved. The page is read first; then one query per type that
   * occurs on the page loads the names and labels.
   */
  async list(
    query: ListQuery<NotificationsWhere, NotificationsSortColumns>
  ): Promise<ListResult<NotificationRow>> {
    const { where, sort, page, perPage } = query
    const conditions = and(
      eq(notifications.recipientAgentId, where.recipientAgentId),
      where.unread ? isNull(notifications.readAt) : undefined
    )

    const [counted] = await this.#db
      .select({ total: count() })
      .from(notifications)
      .where(conditions)
    const rows = await this.#db
      .select()
      .from(notifications)
      .where(conditions)
      .orderBy(
        ...orderFor(
          sort,
          { createdAt: notifications.createdAt },
          desc(notifications.createdAt),
          asc(notifications.id)
        )
      )
      .limit(perPage)
      .offset(offsetFor(page, perPage))

    const actors = await this.#actorsOf(rows)
    const subjects = await this.#subjectsOf(rows)

    return {
      rows: rows.map((row) => ({
        ...row,
        actor: actors.get(`${row.actorType}:${row.actorId}`) ?? {
          kind: 'system',
          id: null,
          name: 'System',
        },
        subject: subjects.get(`${row.subjectType}:${row.subjectId}`) ?? {
          kind: row.subjectType,
          id: row.subjectId,
          label: 'Unavailable',
        },
      })),
      total: counted?.total ?? 0,
    }
  }

  /** How many of an agent's notifications are unread. */
  async countUnread(recipientAgentId: string): Promise<number> {
    const [row] = await this.#db
      .select({ total: count() })
      .from(notifications)
      .where(
        and(eq(notifications.recipientAgentId, recipientAgentId), isNull(notifications.readAt))
      )
    return row?.total ?? 0
  }

  async create(values: NewNotification): Promise<NotificationRecord> {
    const [row] = await this.#db.insert(notifications).values(values).returning()
    return row!
  }

  async markRead(id: string, at = new Date()): Promise<NotificationRecord | null> {
    const [row] = await this.#db
      .update(notifications)
      .set({ readAt: at })
      .where(eq(notifications.id, id))
      .returning()
    return row ?? null
  }

  async markAllRead(recipientAgentId: string, at = new Date()): Promise<number> {
    const rows = await this.#db
      .update(notifications)
      .set({ readAt: at })
      .where(
        and(eq(notifications.recipientAgentId, recipientAgentId), isNull(notifications.readAt))
      )
      .returning({ id: notifications.id })
    return rows.length
  }

  /** The actors of a page, keyed by `type:id`. */
  async #actorsOf(rows: NotificationRecord[]): Promise<Map<string, NotificationActor>> {
    const typed = rows.map((row) => ({ type: row.actorType, id: row.actorId }))
    const actors = new Map<string, NotificationActor>()

    const agentIds = idsOf(typed, 'agent')
    if (agentIds.length > 0) {
      const found = await this.#db
        .select({ id: agents.id, name: agents.name })
        .from(agents)
        .where(inArray(agents.id, agentIds))
      for (const agent of found) {
        actors.set(`agent:${agent.id}`, { kind: 'agent', ...agent })
      }
    }

    const contactIds = idsOf(typed, 'contact')
    if (contactIds.length > 0) {
      const found = await this.#db
        .select({ id: contacts.id, name: contactFullName })
        .from(contacts)
        .where(inArray(contacts.id, contactIds))
      for (const contact of found) {
        actors.set(`contact:${contact.id}`, { kind: 'contact', ...contact })
      }
    }

    return actors
  }

  /** The subjects of a page, keyed by `type:id`. */
  async #subjectsOf(rows: NotificationRecord[]): Promise<Map<string, NotificationSubject>> {
    const typed = rows.map((row) => ({ type: row.subjectType, id: row.subjectId }))
    const subjects = new Map<string, NotificationSubject>()
    const put = (kind: NotificationSubject['kind'], found: { id: string; label: string }[]) => {
      for (const row of found) {
        subjects.set(`${kind}:${row.id}`, { kind, ...row })
      }
    }

    const leadIds = idsOf(typed, 'lead')
    if (leadIds.length > 0) {
      put(
        'lead',
        await this.#db
          .select({ id: leads.id, label: contactFullName })
          .from(leads)
          .innerJoin(contacts, eq(leads.contactId, contacts.id))
          .where(inArray(leads.id, leadIds))
      )
    }

    const dealIds = idsOf(typed, 'deal')
    if (dealIds.length > 0) {
      put(
        'deal',
        await this.#db
          .select({ id: deals.id, label: deals.reference })
          .from(deals)
          .where(inArray(deals.id, dealIds))
      )
    }

    const viewingIds = idsOf(typed, 'viewing')
    if (viewingIds.length > 0) {
      put(
        'viewing',
        await this.#db
          .select({ id: viewings.id, label: properties.title })
          .from(viewings)
          .innerJoin(properties, eq(viewings.propertyId, properties.id))
          .where(inArray(viewings.id, viewingIds))
      )
    }

    const taskIds = idsOf(typed, 'task')
    if (taskIds.length > 0) {
      put(
        'task',
        await this.#db
          .select({ id: tasks.id, label: tasks.title })
          .from(tasks)
          .where(inArray(tasks.id, taskIds))
      )
    }

    const propertyIds = idsOf(typed, 'property')
    if (propertyIds.length > 0) {
      put(
        'property',
        await this.#db
          .select({ id: properties.id, label: properties.title })
          .from(properties)
          .where(inArray(properties.id, propertyIds))
      )
    }

    const contactIds = idsOf(typed, 'contact')
    if (contactIds.length > 0) {
      put(
        'contact',
        await this.#db
          .select({ id: contacts.id, label: contactFullName })
          .from(contacts)
          .where(inArray(contacts.id, contactIds))
      )
    }

    return subjects
  }
}
