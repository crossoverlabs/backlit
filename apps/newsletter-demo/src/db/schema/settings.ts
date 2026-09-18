import { sql } from 'drizzle-orm'
import { check, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

import { citext } from './citext.ts'

/**
 * The settings of the whole app. The check constraint permits one row only.
 *
 * Each settings page saves its own columns, and the first save of any page
 * creates the row. Thus a column that a send requires is null until its page
 * is saved, and the send does the check.
 */
export const settings = pgTable(
  'settings',
  {
    id: integer().primaryKey().default(1),
    newsletterName: text(),
    fromName: text(),
    fromEmail: citext(),
    replyToEmail: citext(),
    postalAddress: text(),
    teamEmails: citext()
      .array()
      .notNull()
      .default(sql`'{}'::citext[]`),
    // Null means that the app uses the default text of the confirmation email.
    confirmationSubject: text(),
    confirmationBody: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [check('settings_single_row', sql`${table.id} = 1`)]
)
