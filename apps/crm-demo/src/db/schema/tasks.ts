import { sql } from 'drizzle-orm'
import { text, uuid, check, index, pgTable, timestamp } from 'drizzle-orm/pg-core'

import { deals } from './deals.ts'
import { leads } from './leads.ts'
import { audit } from './columns.ts'
import { agents } from './agents.ts'
import { contacts } from './contacts.ts'
import { properties } from './properties.ts'
import { taskStatusEnum, taskPriorityEnum } from './enums.ts'

/** A follow-up for one agent. It can point at one subject or stand alone. */
export const tasks = pgTable(
  'tasks',
  {
    id: uuid().primaryKey().defaultRandom(),
    title: text().notNull(),
    description: text(),
    dueAt: timestamp({ withTimezone: true }).notNull(),
    priority: taskPriorityEnum().notNull().default('normal'),
    status: taskStatusEnum().notNull().default('open'),
    assigneeId: uuid()
      .notNull()
      .references(() => agents.id),
    contactId: uuid().references(() => contacts.id, { onDelete: 'cascade' }),
    leadId: uuid().references(() => leads.id, { onDelete: 'cascade' }),
    propertyId: uuid().references(() => properties.id, { onDelete: 'cascade' }),
    dealId: uuid().references(() => deals.id, { onDelete: 'cascade' }),
    completedAt: timestamp({ withTimezone: true }),
    ...audit(),
  },
  (t) => [
    check(
      'tasks_at_most_one_subject',
      sql`num_nonnulls(${t.contactId}, ${t.leadId}, ${t.propertyId}, ${t.dealId}) <= 1`
    ),
    index('tasks_assignee_idx').on(t.assigneeId, t.status, t.dueAt),
  ]
)
