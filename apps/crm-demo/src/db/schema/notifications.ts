import { sql } from 'drizzle-orm'
import { uuid, check, index, jsonb, pgTable, timestamp } from 'drizzle-orm/pg-core'

import { agents } from './agents.ts'
import { actorTypeEnum, subjectTypeEnum, notificationKindEnum } from './enums.ts'

/**
 * One thing an agent must see. The actor and the subject are polymorphic:
 * a type column says which table the id points into, and no foreign key
 * is declared. An `activities` row has one nullable column per subject
 * instead; this table is the other shape, so both can be compared.
 */
export const notifications = pgTable(
  'notifications',
  {
    id: uuid().primaryKey().defaultRandom(),
    recipientAgentId: uuid()
      .notNull()
      .references(() => agents.id, { onDelete: 'cascade' }),
    kind: notificationKindEnum().notNull(),
    actorType: actorTypeEnum().notNull(),
    /** Null when the actor is the system. */
    actorId: uuid(),
    subjectType: subjectTypeEnum().notNull(),
    subjectId: uuid().notNull(),
    /** The event facts a sentence is built from: stages, amounts, times. */
    data: jsonb().$type<Record<string, unknown>>().notNull().default({}),
    readAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'notifications_system_has_no_actor',
      sql`(${t.actorType} = 'system') = (${t.actorId} is null)`
    ),
    index('notifications_recipient_idx').on(t.recipientAgentId, t.createdAt.desc()),
    index('notifications_subject_idx').on(t.subjectType, t.subjectId),
  ]
)
