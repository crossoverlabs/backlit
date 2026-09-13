import type pg from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'

import * as schema from './schema/main.ts'

export function createDatabase(pool: pg.Pool) {
  return drizzle(pool, { schema, casing: 'snake_case' })
}

export type Database = ReturnType<typeof createDatabase>
