import { customType, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

import { subscriberStatusEnum } from './enums.ts'

/** Case-insensitive text. The migration enables the citext extension. */
const citext = customType<{ data: string }>({
  dataType() {
    return 'citext'
  },
})

export const subscribers = pgTable('subscribers', {
  id: uuid().primaryKey().defaultRandom(),
  email: citext().notNull().unique(),
  name: text(),
  status: subscriberStatusEnum().notNull().default('pending'),
  subscribedAt: timestamp({ withTimezone: true }),
  unsubscribedAt: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})
