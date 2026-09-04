import {
  text,
  uuid,
  index,
  integer,
  pgTable,
  timestamp,
  primaryKey,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core'

import { areas } from './areas.ts'
import { deals } from './deals.ts'
import { agents } from './agents.ts'
import { contacts } from './contacts.ts'
import { properties } from './properties.ts'
import { audit, money, currency } from './columns.ts'
import { leadIntentEnum, leadSourceEnum, leadStatusEnum, propertyTypeEnum } from './enums.ts'

/**
 * An inquiry before it becomes a deal. It carries what the contact wants,
 * so the matching service can find properties for it.
 */
export const leads = pgTable(
  'leads',
  {
    id: uuid().primaryKey().defaultRandom(),
    contactId: uuid()
      .notNull()
      .references(() => contacts.id),
    intent: leadIntentEnum().notNull(),
    status: leadStatusEnum().notNull().default('new'),
    source: leadSourceEnum().notNull(),
    assignedAgentId: uuid().references(() => agents.id),
    propertyType: propertyTypeEnum(),
    bedroomsMin: integer(),
    budgetMin: money(),
    budgetMax: money(),
    currency: currency(),
    message: text(),
    /** The listing the inquiry came in on, when it came from one. */
    propertyId: uuid().references(() => properties.id),
    unqualifiedReason: text(),
    convertedDealId: uuid().references((): AnyPgColumn => deals.id),
    archivedAt: timestamp({ withTimezone: true }),
    ...audit(),
  },
  (t) => [
    index('leads_status_idx').on(t.status),
    index('leads_assigned_agent_idx').on(t.assignedAgentId),
    index('leads_created_at_idx').on(t.createdAt),
  ]
)

/** The areas a lead wants to live or work in. */
export const preferredLeadAreas = pgTable(
  'preferred_lead_areas',
  {
    leadId: uuid()
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    areaId: uuid()
      .notNull()
      .references(() => areas.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.leadId, t.areaId] })]
)
