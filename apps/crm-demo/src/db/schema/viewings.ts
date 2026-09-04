import { text, uuid, index, integer, pgTable, timestamp } from 'drizzle-orm/pg-core'

import { deals } from './deals.ts'
import { audit } from './columns.ts'
import { agents } from './agents.ts'
import { contacts } from './contacts.ts'
import { properties } from './properties.ts'
import { viewingStatusEnum, interestLevelEnum } from './enums.ts'

/** An appointment where an agent shows a property to a contact. */
export const viewings = pgTable(
  'viewings',
  {
    id: uuid().primaryKey().defaultRandom(),
    propertyId: uuid()
      .notNull()
      .references(() => properties.id),
    contactId: uuid()
      .notNull()
      .references(() => contacts.id),
    agentId: uuid()
      .notNull()
      .references(() => agents.id),
    dealId: uuid().references(() => deals.id),
    scheduledAt: timestamp({ withTimezone: true }).notNull(),
    durationMinutes: integer().notNull().default(45),
    status: viewingStatusEnum().notNull().default('scheduled'),
    interestLevel: interestLevelEnum(),
    feedback: text(),
    cancelReason: text(),
    ...audit(),
  },
  (t) => [
    index('viewings_agent_schedule_idx').on(t.agentId, t.scheduledAt),
    index('viewings_property_idx').on(t.propertyId),
    index('viewings_contact_idx').on(t.contactId),
  ]
)
