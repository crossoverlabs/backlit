import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

import { deliveries } from './deliveries.ts'
import { deliveryEventTypeEnum } from './enums.ts'

/** The events of a delivery. The app adds rows and does not change them. */
export const deliveryEvents = pgTable(
  'delivery_events',
  {
    id: uuid().primaryKey().defaultRandom(),
    deliveryId: uuid()
      .notNull()
      .references(() => deliveries.id, { onDelete: 'cascade' }),
    type: deliveryEventTypeEnum().notNull(),
    /** The clicked link. Null unless the type is `clicked`. */
    url: text(),
    /** A provider can report one event more than one time. Null for an event that the app writes. */
    providerEventId: text().unique(),
    occurredAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('delivery_events_delivery_id_idx').on(table.deliveryId)]
)
