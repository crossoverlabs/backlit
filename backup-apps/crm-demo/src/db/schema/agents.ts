import { text, uuid, boolean, pgTable, uniqueIndex } from 'drizzle-orm/pg-core'

import { agentRoleEnum } from './enums.ts'
import { audit, citext } from './columns.ts'

/** The people who use the CRM. Every assignment and audit column points here. */
export const agents = pgTable(
  'agents',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    email: citext().notNull(),
    phone: text().notNull(),
    role: agentRoleEnum().notNull().default('agent'),
    active: boolean().notNull().default(true),
    /** A scrypt hash. Null means the agent cannot sign in. */
    passwordHash: text(),
    ...audit(),
  },
  (t) => [uniqueIndex('agents_email_idx').on(t.email)]
)
