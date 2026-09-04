import { char, uuid, numeric, timestamp, customType, type AnyPgColumn } from 'drizzle-orm/pg-core'

import { agents } from './agents.ts'

/** Case-insensitive text. The `citext` extension must exist in the database. */
export const citext = customType<{ data: string }>({
  dataType() {
    return 'citext'
  },
})

/** A money amount. Fourteen digits with two decimals, read as a number. */
export function money() {
  return numeric({ precision: 14, scale: 2, mode: 'number' })
}

/** The ISO 4217 code beside a money amount. The demo uses INR. */
export function currency() {
  return char({ length: 3 }).notNull().default('INR')
}

/** The audit columns every aggregate table carries. */
export function audit() {
  return {
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    createdBy: uuid().references((): AnyPgColumn => agents.id),
  }
}
