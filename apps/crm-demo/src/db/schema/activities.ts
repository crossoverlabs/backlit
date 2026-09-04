import { sql } from 'drizzle-orm'
import { text, uuid, check, index, pgTable, timestamp } from 'drizzle-orm/pg-core'

import { deals } from './deals.ts'
import { leads } from './leads.ts'
import { agents } from './agents.ts'
import { contacts } from './contacts.ts'
import { properties } from './properties.ts'
import { activityKindEnum } from './enums.ts'

/**
 * One entry of a timeline. It belongs to exactly one subject: a contact, a
 * lead, a property, or a deal.
 */
export const activities = pgTable(
  'activities',
  {
    id: uuid().primaryKey().defaultRandom(),
    kind: activityKindEnum().notNull(),
    contactId: uuid().references(() => contacts.id, { onDelete: 'cascade' }),
    leadId: uuid().references(() => leads.id, { onDelete: 'cascade' }),
    propertyId: uuid().references(() => properties.id, { onDelete: 'cascade' }),
    dealId: uuid().references(() => deals.id, { onDelete: 'cascade' }),
    agentId: uuid()
      .notNull()
      .references(() => agents.id),
    occurredAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    summary: text().notNull(),
    body: text(),
    outcome: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'activities_one_subject',
      sql`num_nonnulls(${t.contactId}, ${t.leadId}, ${t.propertyId}, ${t.dealId}) = 1`
    ),
    index('activities_contact_idx').on(t.contactId, t.occurredAt.desc()),
    index('activities_lead_idx').on(t.leadId, t.occurredAt.desc()),
    index('activities_property_idx').on(t.propertyId, t.occurredAt.desc()),
    index('activities_deal_idx').on(t.dealId, t.occurredAt.desc()),
    index('activities_agent_idx').on(t.agentId, t.occurredAt.desc()),
  ]
)
