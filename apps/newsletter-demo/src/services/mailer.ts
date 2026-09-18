import type { Resend } from 'resend'

import { E_EMAIL_NOT_SENT, E_SENDER_NOT_CONFIGURED } from '../errors.ts'
import {
  composeConfirmation,
  composeNewsletter,
  fillUnsubscribeUrl,
} from '../shared/emails/compose.ts'
import type { SettingsRepository } from '../repositories/settings_repository.ts'
import {
  DEFAULT_CONFIRMATION_BODY,
  DEFAULT_CONFIRMATION_SUBJECT,
  fillPlaceholders,
} from '../shared/emails/confirmation_template.ts'

/** Composes the emails that the app sends directly, and sends them through Resend. */
export class Mailer {
  #resend: Resend
  #settings: SettingsRepository

  constructor(resend: Resend, settings: SettingsRepository) {
    this.#resend = resend
    this.#settings = settings
  }

  /** Returns the from header and the reply-to address of each email. */
  async #sender() {
    const saved = await this.#settings.get()
    if (!saved?.fromName || !saved.fromEmail) throw new E_SENDER_NOT_CONFIGURED()

    // The name is in quotation marks, because it can contain a comma.
    const name = saved.fromName.replaceAll('\\', '\\\\').replaceAll('"', '\\"')
    return {
      from: `"${name}" <${saved.fromEmail}>`,
      replyTo: saved.replyToEmail,
      confirmationSubject: saved.confirmationSubject ?? DEFAULT_CONFIRMATION_SUBJECT,
      confirmationBody: saved.confirmationBody ?? DEFAULT_CONFIRMATION_BODY,
    }
  }

  /**
   * Sends the confirmation email to a pending subscriber. The subject and the
   * body come from the Confirmation email settings page, or from the defaults.
   */
  async sendConfirmation({ email, confirmUrl }: { email: string; confirmUrl: string }) {
    const sender = await this.#sender()
    const { newsletterName, postalAddress } = await this.#settings.emailValues()
    const placeholders = { newsletter_name: newsletterName, confirm_url: confirmUrl }

    const { error } = await this.#resend.emails.send({
      from: sender.from,
      to: email,
      ...(sender.replyTo ? { replyTo: sender.replyTo } : {}),
      subject: fillPlaceholders(sender.confirmationSubject, placeholders),
      html: composeConfirmation({
        bodyMarkdown: fillPlaceholders(sender.confirmationBody, placeholders),
        newsletterName,
        postalAddress,
      }),
      tags: [{ name: 'type', value: 'confirmation' }],
    })
    if (error) throw new E_EMAIL_NOT_SENT(['confirmation'], { cause: error })
  }

  /**
   * Sends a draft to one address, so that the editor sees it in a mail client.
   * It writes no delivery. The `test` tag lets the webhook ignore its events.
   * The unsubscribe link goes nowhere, because a test has no subscriber.
   */
  async sendTest({
    email,
    draft,
  }: {
    email: string
    draft: { subject: string; previewText: string; bodyMarkdown: string }
  }) {
    const sender = await this.#sender()
    const { newsletterName, postalAddress } = await this.#settings.emailValues()

    const { error } = await this.#resend.emails.send({
      from: sender.from,
      to: email,
      ...(sender.replyTo ? { replyTo: sender.replyTo } : {}),
      subject: `[Test] ${draft.subject}`,
      html: composeNewsletter({
        subject: draft.subject,
        previewText: draft.previewText,
        bodyMarkdown: draft.bodyMarkdown,
        newsletterName,
        postalAddress,
        unsubscribeUrl: '#',
      }),
      tags: [{ name: 'type', value: 'test' }],
    })
    if (error) throw new E_EMAIL_NOT_SENT(['test'], { cause: error })
  }

  /**
   * Composes a newsletter one time for a batch of recipients. The HTML has no
   * unsubscribe link yet. `sendNewsletter` sets the link of each recipient.
   */
  async prepareNewsletter(newsletter: {
    id: string
    subject: string
    previewText: string
    bodyMarkdown: string
  }) {
    const sender = await this.#sender()
    const { newsletterName, postalAddress } = await this.#settings.emailValues()

    return {
      newsletterId: newsletter.id,
      from: sender.from,
      replyTo: sender.replyTo,
      subject: newsletter.subject,
      html: composeNewsletter({
        subject: newsletter.subject,
        previewText: newsletter.previewText,
        bodyMarkdown: newsletter.bodyMarkdown,
        newsletterName,
        postalAddress,
        unsubscribeUrl: null,
      }),
    }
  }

  /**
   * Sends a prepared newsletter to one recipient, and returns the ID that
   * Resend gave to the email. The delivery ID is the idempotency key, so a
   * retry of the batch does not send a second email. The two headers give a
   * mail client its unsubscribe button.
   */
  async sendNewsletter(
    prepared: Awaited<ReturnType<Mailer['prepareNewsletter']>>,
    recipient: { deliveryId: string; email: string; unsubscribeUrl: string }
  ) {
    const { data, error } = await this.#resend.emails.send(
      {
        from: prepared.from,
        to: recipient.email,
        ...(prepared.replyTo ? { replyTo: prepared.replyTo } : {}),
        subject: prepared.subject,
        html: fillUnsubscribeUrl(prepared.html, recipient.unsubscribeUrl),
        headers: {
          'List-Unsubscribe': `<${recipient.unsubscribeUrl}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
        tags: [
          { name: 'type', value: 'newsletter' },
          { name: 'newsletter_id', value: prepared.newsletterId },
        ],
      },
      { idempotencyKey: `delivery-${recipient.deliveryId}` }
    )
    if (error || !data) throw new E_EMAIL_NOT_SENT(['newsletter'], { cause: error })
    return data.id
  }
}
