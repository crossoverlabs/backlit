import pg from 'pg'
import { parseArgs } from 'node:util'

import { createDatabase } from '../src/db/client.ts'
import { PasswordHasher } from '../src/services/password_hasher.ts'
import { UsersRepository } from '../src/repositories/users_repository.ts'

/**
 * Creates an editor who can log in, or replaces the name and the password of
 * the editor with this email. A replaced password ends the old sessions.
 *
 *   pnpm user:create --email=editor@example.com --name=Editor --password=secret
 */

const { values: args } = parseArgs({
  options: {
    email: { type: 'string' },
    name: { type: 'string' },
    password: { type: 'string' },
  },
})

if (!args.email || !args.name || !args.password) {
  throw new Error('Give --email, --name, and --password.')
}

const connectionString = process.env.DATABASE_URL?.trim()
if (!connectionString) {
  throw new Error('Set DATABASE_URL in apps/newsletter-demo/.env before creating an editor.')
}

const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 })

try {
  const users = new UsersRepository(createDatabase(pool))
  const passwordHash = await new PasswordHasher().hash(args.password)
  const editor = await users.upsert({ email: args.email, name: args.name, passwordHash })
  console.log(`Editor ${editor.email} can log in.`)
} finally {
  await pool.end()
}
