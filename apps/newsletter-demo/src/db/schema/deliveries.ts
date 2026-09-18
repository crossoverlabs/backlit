import { index, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'

import { citext } from './citext.ts'
import { newsletters } from './newsletters.ts'
import { subscribers } from './subscribers.ts'
import { bounceTypeEnum, deliveryProviderEnum, deliveryStatusEnum } from './enums.ts'

/** One row for each recipient of each newsletter. */
export const deliveries = pgTable(
  'deliveries',
  {
    id: uuid().primaryKey().defaultRandom(),
    newsletterId: uuid()
      .notNull()
      .references(() => newsletters.id),
    subscriberId: uuid()
      .notNull()
      .references(() => subscribers.id),
    email: citext().notNull(),
    provider: deliveryProviderEnum().notNull(),
    providerMessageId: text().unique(),
    status: deliveryStatusEnum().notNull().default('queued'),
    bounceType: bounceTypeEnum(),
    error: text(),
    sentAt: timestamp({ withTimezone: true }),
    deliveredAt: timestamp({ withTimezone: true }),
    bouncedAt: timestamp({ withTimezone: true }),
    complainedAt: timestamp({ withTimezone: true }),
    firstOpenedAt: timestamp({ withTimezone: true }),
    firstClickedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('deliveries_newsletter_id_subscriber_id_unique').on(
      table.newsletterId,
      table.subscriberId
    ),
    // The send progress counts the deliveries of one newsletter by status.
    index('deliveries_newsletter_id_status_idx').on(table.newsletterId, table.status),
    // The subscriber timeline reads the deliveries of one subscriber.
    index('deliveries_subscriber_id_idx').on(table.subscriberId),
  ]
)
