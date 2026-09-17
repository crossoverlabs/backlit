import { sql } from 'drizzle-orm'
import { char, text, uuid, index, pgTable, timestamp } from 'drizzle-orm/pg-core'

import { agents } from './agents.ts'
import { audit, citext } from './columns.ts'
import { contactKindEnum, leadSourceEnum } from './enums.ts'

/**
 * A person or company the agency deals with. The role, buyer or seller or
 * tenant or landlord, comes from the deals the contact is a party to.
 */
export const contacts = pgTable(
  'contacts',
  {
    id: uuid().primaryKey().defaultRandom(),
    kind: contactKindEnum().notNull().default('person'),
    firstName: text().notNull(),
    lastName: text(),
    companyName: text(),
    email: citext(),
    phone: text().notNull(),
    secondaryPhone: text(),
    source: leadSourceEnum(),
    ownerAgentId: uuid().references(() => agents.id),
    addressLine: text(),
    city: text(),
    pinCode: char({ length: 6 }),
    notes: text(),
    archivedAt: timestamp({ withTimezone: true }),
    ...audit(),
  },
  (t) => [
    index('contacts_owner_agent_idx').on(t.ownerAgentId),
    index('contacts_name_trgm_idx').using(
      'gin',
      sql`(${t.firstName} || ' ' || coalesce(${t.lastName}, '')) gin_trgm_ops`
    ),
    index('contacts_phone_trgm_idx').using('gin', sql`${t.phone} gin_trgm_ops`),
    index('contacts_email_trgm_idx').using('gin', sql`(${t.email}::text) gin_trgm_ops`),
  ]
)
