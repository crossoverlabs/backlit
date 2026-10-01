import pg from 'pg'
import { Resend } from 'resend'

import { APP_NAME } from './config.ts'
import { createDatabase } from './db/client.ts'
import { Worker } from './services/worker.ts'
import { Mailer } from './services/mailer.ts'
import { PasswordHasher } from './services/password_hasher.ts'
import { UsersRepository } from './repositories/users_repository.ts'
import { IngestService } from './services/ingest_service.ts'
import { SendService } from './services/send_service.ts'
import { NewsletterService } from './services/newsletter_service.ts'
import { SettingsRepository } from './repositories/settings_repository.ts'
import { SubscriptionService } from './services/subscription_service.ts'
import { UnsubscribeTokenService } from './services/unsubscribe_token.ts'
import { DeliveriesRepository } from './repositories/deliveries_repository.ts'
import { SubscribersRepository } from './repositories/subscribers_repository.ts'
import { NewslettersRepository } from './repositories/newsletters_repository.ts'
import { EmailVerificationService } from './services/email_verification_service.ts'

/** Returns an environment variable, or stops the start of the app when it is absent. */
function requireEnv(name: string) {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`Set ${name} in apps/newsletter-demo/.env before starting the app.`)
  }
  return value
}

/** Signs the unsubscribe tokens, and the session cookie through the Hono adapter. */
export const appSecret = requireEnv('APP_SECRET')

export const pool = new pg.Pool({
  connectionString: requireEnv('DATABASE_URL'),
  max: 4,
  connectionTimeoutMillis: 10_000,
})
const db = createDatabase(pool)

export const repositories = {
  deliveries: new DeliveriesRepository(db),
  newsletters: new NewslettersRepository(db),
  settings: new SettingsRepository(db, { fallbackNewsletterName: APP_NAME }),
  subscribers: new SubscribersRepository(db),
  users: new UsersRepository(db),
}

const verification = new EmailVerificationService(db)
const unsubscribeTokens = new UnsubscribeTokenService(appSecret)
const mailer = new Mailer(new Resend(requireEnv('RESEND_API_KEY')), repositories.settings)

const ingest = new IngestService(db)
const subscriptions = new SubscriptionService(
  repositories.subscribers,
  verification,
  unsubscribeTokens,
  mailer,
  { publicUrl: requireEnv('PUBLIC_URL') }
)

export const services = {
  ingest,
  mailer,
  newsletters: new NewsletterService(repositories.newsletters),
  passwords: new PasswordHasher(),
  sends: new SendService(db),
  subscriptions,
  verification,
  worker: new Worker(db, ingest, {
    mailer,
    unsubscribeUrl: (subscriberId, newsletterId) =>
      subscriptions.unsubscribeUrl(subscriberId, newsletterId),
  }),
}
