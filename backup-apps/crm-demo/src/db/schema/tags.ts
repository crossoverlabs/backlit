import { text, uuid, pgTable, primaryKey, uniqueIndex } from 'drizzle-orm/pg-core'

import { contacts } from './contacts.ts'

/** A label an agent puts on contacts. The tone colors its badge. */
export const tags = pgTable(
  'tags',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    tone: text().notNull().default('neutral'),
  },
  (t) => [uniqueIndex('tags_name_idx').on(t.name)]
)

/** The tags on one contact. */
export const contactTags = pgTable(
  'contact_tags',
  {
    contactId: uuid()
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    tagId: uuid()
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.contactId, t.tagId] })]
)
