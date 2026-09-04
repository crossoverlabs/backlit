import { text, uuid, pgTable, uniqueIndex, doublePrecision } from 'drizzle-orm/pg-core'

/** A locality of the city, for example DLF Phase 2 or Sohna Road. */
export const areas = pgTable(
  'areas',
  {
    id: uuid().primaryKey().defaultRandom(),
    city: text().notNull().default('Gurgaon'),
    name: text().notNull(),
    slug: text().notNull(),
    lat: doublePrecision(),
    lng: doublePrecision(),
  },
  (t) => [uniqueIndex('areas_slug_idx').on(t.slug)]
)
