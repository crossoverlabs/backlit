import pg from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'

import * as schema from './schema.ts'

const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ?? 'postgres://backlit:backlit@localhost:5544/ecom_demo',
})

export const db = drizzle(pool, { schema })
