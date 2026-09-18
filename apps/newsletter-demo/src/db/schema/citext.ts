import { customType } from 'drizzle-orm/pg-core'

/** Case-insensitive text. The migration enables the citext extension. */
export const citext = customType<{ data: string }>({
  dataType() {
    return 'citext'
  },
})
