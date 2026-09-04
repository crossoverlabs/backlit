import { sql } from 'drizzle-orm'

import { db } from './client.ts'

/*
 * The extensions the schema needs. `drizzle-kit push` does not create
 * extensions, so this runs before it: `pnpm db:prepare && pnpm db:migrate`.
 */
await db.execute(sql`create extension if not exists citext`)
await db.execute(sql`create extension if not exists pg_trgm`)

console.log('Extensions ready: citext, pg_trgm')
process.exit(0)
