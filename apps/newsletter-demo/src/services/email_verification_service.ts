import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, isNull } from 'drizzle-orm'

import type { Database } from '../db/client.ts'
import { emailVerificationTokens, subscribers } from '../db/schema/main.ts'

/** Creates confirmation tokens and confirms pending subscriptions. */
export class EmailVerificationService {
  #db: Database

  constructor(db: Database) {
    this.#db = db
  }

  /** Returns the raw token once. This method does not send email. */
  async createToken(subscriberId: string) {
    return this.#db.transaction(async (tx) => {
      // All token changes lock the subscriber first, including confirmation.
      const [subscriber] = await tx
        .select({ id: subscribers.id })
        .from(subscribers)
        .where(and(eq(subscribers.id, subscriberId), eq(subscribers.status, 'pending')))
        .for('update')
      if (!subscriber) return null

      const token = randomBytes(32).toString('base64url')
      const tokenHash = createHash('sha256').update(token).digest('hex')
      const createdAt = new Date()
      const expiresAt = new Date(createdAt.getTime() + 24 * 60 * 60 * 1000)

      await tx
        .update(emailVerificationTokens)
        .set({ invalidatedAt: createdAt })
        .where(
          and(
            eq(emailVerificationTokens.subscriberId, subscriberId),
            isNull(emailVerificationTokens.usedAt),
            isNull(emailVerificationTokens.invalidatedAt)
          )
        )
      await tx.insert(emailVerificationTokens).values({
        subscriberId,
        tokenHash,
        createdAt,
        expiresAt,
      })

      return { token, expiresAt }
    })
  }

  /** Returns the confirmed subscriber, or null when confirmation is not valid. */
  async confirm(token: string) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null
    const tokenHash = createHash('sha256').update(token).digest('hex')

    return this.#db.transaction(async (tx) => {
      const [verification] = await tx
        .select({ subscriberId: emailVerificationTokens.subscriberId })
        .from(emailVerificationTokens)
        .where(eq(emailVerificationTokens.tokenHash, tokenHash))
      if (!verification) return null

      const [subscriber] = await tx
        .select({ id: subscribers.id })
        .from(subscribers)
        .where(
          and(eq(subscribers.id, verification.subscriberId), eq(subscribers.status, 'pending'))
        )
        .for('update')
      if (!subscriber) return null

      const confirmedAt = new Date()
      const [consumed] = await tx
        .update(emailVerificationTokens)
        .set({ usedAt: confirmedAt })
        .where(
          and(
            eq(emailVerificationTokens.tokenHash, tokenHash),
            isNull(emailVerificationTokens.usedAt),
            isNull(emailVerificationTokens.invalidatedAt),
            gt(emailVerificationTokens.expiresAt, confirmedAt)
          )
        )
        .returning({ id: emailVerificationTokens.id })
      if (!consumed) return null

      const [confirmed] = await tx
        .update(subscribers)
        .set({ status: 'active', subscribedAt: confirmedAt, updatedAt: confirmedAt })
        .where(eq(subscribers.id, subscriber.id))
        .returning()

      return confirmed ?? null
    })
  }
}
