import pg from 'pg'

import { createDatabase } from './db/client.ts'
import { SubscribersRepository } from './repositories/subscribers_repository.ts'
import { NewslettersRepository } from './repositories/newsletters_repository.ts'
import { NewsletterService } from './services/newsletter_service.ts'
import { SettingsRepository } from './repositories/settings_repository.ts'

const connectionString = process.env.DATABASE_URL?.trim()
if (!connectionString) {
  throw new Error('Set DATABASE_URL in apps/newsletter-demo/.env before starting the app.')
}

export const pool = new pg.Pool({ connectionString, max: 4, connectionTimeoutMillis: 10_000 })
const db = createDatabase(pool)

export const repositories = {
  newsletters: new NewslettersRepository(db),
  settings: new SettingsRepository(db),
  subscribers: new SubscribersRepository(db),
}

export const services = {
  newsletters: new NewsletterService(repositories.newsletters),
}
