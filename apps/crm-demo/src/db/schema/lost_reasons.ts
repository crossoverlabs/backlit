import { text, uuid, boolean, pgTable } from 'drizzle-orm/pg-core'

/** Why a deal was lost. An agent picks one when closing a deal as lost. */
export const lostReasons = pgTable('lost_reasons', {
  id: uuid().primaryKey().defaultRandom(),
  label: text().notNull(),
  active: boolean().notNull().default(true),
})
