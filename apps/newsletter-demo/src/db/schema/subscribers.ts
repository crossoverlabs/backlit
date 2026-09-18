import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

import { citext } from './citext.ts'
import { subscriberSourceEnum, subscriberStatusEnum } from './enums.ts'

export const subscribers = pgTable('subscribers', {
  id: uuid().primaryKey().defaultRandom(),
  email: citext().notNull().unique(),
  name: text(),
  status: subscriberStatusEnum().notNull().default('pending'),
  source: subscriberSourceEnum().notNull().default('manual'),
  subscribedAt: timestamp({ withTimezone: true }),
  unsubscribedAt: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})
