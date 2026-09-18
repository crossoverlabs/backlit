import type { Mailer } from './mailer.ts'
import type { UnsubscribeTokenService } from './unsubscribe_token.ts'
import type { EmailVerificationService } from './email_verification_service.ts'
import type { SubscribersRepository } from '../repositories/subscribers_repository.ts'

/** The public signup, the confirmation email, and the unsubscribe of a subscriber. */
export class SubscriptionService {
  #subscribers: SubscribersRepository
  #verification: EmailVerificationService
  #unsubscribeTokens: UnsubscribeTokenService
  #mailer: Pick<Mailer, 'sendConfirmation'>
  #publicUrl: string

  constructor(
    subscribers: SubscribersRepository,
    verification: EmailVerificationService,
    unsubscribeTokens: UnsubscribeTokenService,
    // Only the one method, so a spec can give an object that sends no email.
    mailer: Pick<Mailer, 'sendConfirmation'>,
    options: { publicUrl: string }
  ) {
    this.#subscribers = subscribers
    this.#verification = verification
    this.#unsubscribeTokens = unsubscribeTokens
    this.#mailer = mailer
    this.#publicUrl = options.publicUrl.replace(/\/+$/, '')
  }

  /**
   * Adds a pending subscriber for the public signup and sends the confirmation
   * email. A pending address gets a new email. An address with a different
   * status gets nothing, and the caller gives the same response for each case,
   * thus the signup does not show which addresses are subscribed.
   */
  async subscribe(email: string) {
    const subscriber =
      (await this.#subscribers.findByEmail(email)) ??
      (await this.#subscribers.create({ email, name: null, status: 'pending', source: 'form' })) ??
      // A request for the same address ran at the same time and made the row.
      (await this.#subscribers.findByEmail(email))

    if (subscriber?.status === 'pending') {
      await this.sendConfirmation(subscriber.id)
    }
  }

  /**
   * Sends a new confirmation email to a pending subscriber. A new token makes
   * the tokens of earlier emails not valid. The errors of the mailer go to the
   * caller.
   */
  async sendConfirmation(subscriberId: string) {
    const subscriber = await this.#subscribers.find(subscriberId)
    const created = subscriber === null ? null : await this.#verification.createToken(subscriber.id)
    if (subscriber === null || created === null) {
      return { kind: 'not_pending' as const }
    }

    await this.#mailer.sendConfirmation({
      email: subscriber.email,
      confirmUrl: `${this.#publicUrl}/confirm/${created.token}`,
    })
    return { kind: 'sent' as const }
  }

  /** Returns the address that an email puts in its unsubscribe link and headers. */
  unsubscribeUrl(subscriberId: string, newsletterId: string) {
    const token = this.#unsubscribeTokens.sign({ subscriberId, newsletterId })
    return `${this.#publicUrl}/unsubscribe/${token}`
  }

  /** Returns the subscriber of an unsubscribe token, or null when the token is not valid. */
  async findByUnsubscribeToken(token: string) {
    const payload = this.#unsubscribeTokens.verify(token)
    return payload === null ? null : this.#subscribers.find(payload.subscriberId)
  }

  /**
   * Unsubscribes the subscriber of a token. It returns false only when the
   * token is not valid. A subscriber who is already unsubscribed gets `true`,
   * because a mail client can send the one-click request more than one time.
   */
  async unsubscribe(token: string) {
    const payload = this.#unsubscribeTokens.verify(token)
    if (payload === null) return false

    await this.#subscribers.unsubscribe(payload.subscriberId)
    return true
  }
}
