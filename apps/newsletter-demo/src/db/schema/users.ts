import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

import { citext } from './citext.ts'

/**
 * The editors who log in to the app. The token version changes when the old
 * sessions of an editor must end, for example after a password change.
 */
export const users = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(),
  email: citext().notNull().unique(),
  name: text().notNull(),
  passwordHash: text().notNull(),
  tokenVersion: integer().notNull().default(1),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})
