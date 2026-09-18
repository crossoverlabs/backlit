import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

import { newsletterStatusEnum } from './enums.ts'

export const newsletters = pgTable('newsletters', {
  id: uuid().primaryKey().defaultRandom(),
  subject: text().notNull().default(''),
  previewText: text().notNull().default(''),
  bodyMarkdown: text().notNull().default(''),
  status: newsletterStatusEnum().notNull().default('draft'),
  recipientCount: integer(),
  sendingStartedAt: timestamp({ withTimezone: true }),
  sentAt: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})
