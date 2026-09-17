import pg from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'

import * as schema from './schema/main.ts'

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? 'postgres://localhost:5432/crm_demo',
})

export const db = drizzle(pool, { schema, casing: 'snake_case' })
