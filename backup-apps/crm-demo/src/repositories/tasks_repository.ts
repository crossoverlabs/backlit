import { alias } from 'drizzle-orm/pg-core'
import { eq, lt, sql, asc, and, gte, count, ilike, inArray } from 'drizzle-orm'

import { contactFullName } from './contacts_repository.ts'
import { orderFor, offsetFor, contains } from './helpers.ts'
import { subjectCondition } from './activities_repository.ts'
import { deals, leads, tasks, agents, contacts, properties } from '../db/schema/main.ts'
import type {
  Db,
  Tx,
  NewTask,
  TaskRow,
  ListQuery,
  ListResult,
  TaskRecord,
  TasksWhere,
  TaskSubject,
  TasksSortColumns,
} from '../types.ts'

/** The contact of a lead, joined a second time under its own alias. */
const leadContact = alias(contacts, 'lead_contact')
const leadContactName = sql<string>`(${leadContact.firstName} || ' ' || coalesce(${leadContact.lastName}, ''))`

/** Reads and writes the tasks table. */
export class TasksRepository {
  #db: Db | Tx

  constructor(db: Db | Tx) {
    this.#db = db
  }

  /** The same repository on a transaction. */
  using(tx: Tx) {
    return new TasksRepository(tx)
  }

  async list(query: ListQuery<TasksWhere, TasksSortColumns>): Promise<ListResult<TaskRow>> {
    const { where, sort, page, perPage } = query
    const search = where.search?.trim()
    const conditions = and(
      where.status === undefined || where.status.length === 0
        ? undefined
        : inArray(tasks.status, where.status),
      where.priority === undefined || where.priority.length === 0
        ? undefined
        : inArray(tasks.priority, where.priority),
      where.assigneeId === undefined ? undefined : eq(tasks.assigneeId, where.assigneeId),
      where.subject === undefined ? undefined : subjectCondition(tasks, where.subject),
      where.dueFrom === undefined ? undefined : gte(tasks.dueAt, where.dueFrom),
      where.dueTo === undefined ? undefined : lt(tasks.dueAt, where.dueTo),
      where.overdue ? and(eq(tasks.status, 'open'), lt(tasks.dueAt, new Date())) : undefined,
      search === undefined || search === '' ? undefined : ilike(tasks.title, contains(search))
    )

    const [counted] = await this.#db.select({ total: count() }).from(tasks).where(conditions)
    const rows = await this.#select()
      .where(conditions)
      .orderBy(
        ...orderFor(
          sort,
          {
            dueAt: tasks.dueAt,
            priority: tasks.priority,
            status: tasks.status,
            title: tasks.title,
            createdAt: tasks.createdAt,
          },
          asc(tasks.dueAt),
          asc(tasks.id)
        )
      )
      .limit(perPage)
      .offset(offsetFor(page, perPage))

    return { rows: rows.map(toRow), total: counted?.total ?? 0 }
  }

  async find(id: string): Promise<TaskRow | null> {
    const [row] = await this.#select().where(eq(tasks.id, id))
    return row === undefined ? null : toRow(row)
  }

  async create(values: NewTask): Promise<TaskRecord> {
    const [row] = await this.#db.insert(tasks).values(values).returning()
    return row!
  }

  async update(id: string, values: Partial<NewTask>): Promise<TaskRecord | null> {
    const [row] = await this.#db.update(tasks).set(values).where(eq(tasks.id, id)).returning()
    return row ?? null
  }

  async complete(id: string, at = new Date()): Promise<TaskRecord | null> {
    return this.update(id, { status: 'done', completedAt: at })
  }

  async reopen(id: string): Promise<TaskRecord | null> {
    return this.update(id, { status: 'open', completedAt: null })
  }

  async delete(id: string): Promise<boolean> {
    const rows = await this.#db.delete(tasks).where(eq(tasks.id, id)).returning({ id: tasks.id })
    return rows.length > 0
  }

  /** How many open tasks of an agent are past due. */
  async countOverdue(assigneeId?: string): Promise<number> {
    const [row] = await this.#db
      .select({ total: count() })
      .from(tasks)
      .where(
        and(
          eq(tasks.status, 'open'),
          lt(tasks.dueAt, new Date()),
          assigneeId === undefined ? undefined : eq(tasks.assigneeId, assigneeId)
        )
      )
    return row?.total ?? 0
  }

  #select() {
    return this.#db
      .select({
        task: tasks,
        assignee: { id: agents.id, name: agents.name },
        contactName: contactFullName,
        leadContactName,
        propertyTitle: properties.title,
        dealReference: deals.reference,
      })
      .from(tasks)
      .innerJoin(agents, eq(tasks.assigneeId, agents.id))
      .leftJoin(contacts, eq(tasks.contactId, contacts.id))
      .leftJoin(leads, eq(tasks.leadId, leads.id))
      .leftJoin(leadContact, eq(leads.contactId, leadContact.id))
      .leftJoin(properties, eq(tasks.propertyId, properties.id))
      .leftJoin(deals, eq(tasks.dealId, deals.id))
      .$dynamic()
  }
}

function toRow(row: {
  task: TaskRecord
  assignee: TaskRow['assignee']
  contactName: string | null
  leadContactName: string | null
  propertyTitle: string | null
  dealReference: string | null
}): TaskRow {
  return { ...row.task, assignee: row.assignee, subject: subjectOf(row) }
}

function subjectOf(row: {
  task: TaskRecord
  contactName: string | null
  leadContactName: string | null
  propertyTitle: string | null
  dealReference: string | null
}): TaskSubject | null {
  const { task } = row
  if (task.contactId !== null) {
    return { kind: 'contact', id: task.contactId, label: row.contactName ?? 'Contact' }
  }
  if (task.leadId !== null) {
    return { kind: 'lead', id: task.leadId, label: row.leadContactName ?? 'Lead' }
  }
  if (task.propertyId !== null) {
    return { kind: 'property', id: task.propertyId, label: row.propertyTitle ?? 'Property' }
  }
  if (task.dealId !== null) {
    return { kind: 'deal', id: task.dealId, label: row.dealReference ?? 'Deal' }
  }
  return null
}
