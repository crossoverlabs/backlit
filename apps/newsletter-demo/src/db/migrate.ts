import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { migrate } from 'drizzle-orm/node-postgres/migrator'

import { createDatabase } from './client.ts'

const connectionString = process.env.DATABASE_URL?.trim()
if (!connectionString) {
  throw new Error('Set DATABASE_URL in apps/newsletter-demo/.env before running migrations.')
}

const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 })

try {
  await migrate(createDatabase(pool), {
    migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)),
  })
  console.log('Newsletter database migrations applied.')
} finally {
  await pool.end()
}
