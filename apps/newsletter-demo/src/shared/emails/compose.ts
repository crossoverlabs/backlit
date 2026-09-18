import { renderMarkdown } from './markdown.ts'
import { CONFIRMATION_SHELL, NEWSLETTER_SHELL } from './generated/shells.ts'
import { CONFIRMATION_PLACEHOLDERS, NEWSLETTER_PLACEHOLDERS } from './placeholders.ts'

/** The values of one newsletter email. Each value is plain text, not HTML. */
export type NewsletterEmailValues = {
  subject: string
  previewText: string
  bodyMarkdown: string
  newsletterName: string
  postalAddress: string
  /**
   * Null leaves the placeholder of the link in the HTML. A send composes the
   * email one time for a batch, and `fillUnsubscribeUrl` sets the link of each
   * recipient.
   */
  unsubscribeUrl: string | null
}

/** The values of one confirmation email. Each value is plain text, not HTML. */
export type ConfirmationEmailValues = {
  /** The Markdown body, with its `{{…}}` placeholders already filled. */
  bodyMarkdown: string
  newsletterName: string
  postalAddress: string
}

/** The inbox shows a maximum of approximately 150 characters after the subject. */
const PREVIEW_LENGTH = 150

/** Characters that an inbox does not show. They fill the remaining preview space. */
const PREVIEW_PADDING = '‌​‍‎‏﻿'

/** Makes plain text safe as element text and as an attribute value. */
export function escapeHtml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/** Escapes the text and keeps its line breaks. */
function escapeLines(text: string) {
  return escapeHtml(text).replaceAll(/\r?\n/g, '<br />')
}

/**
 * Adds padding after the preview text. Without it, the inbox continues the
 * preview with the first words of the email.
 */
function previewHtml(text: string) {
  const shown = text.slice(0, PREVIEW_LENGTH)
  return escapeHtml(shown) + PREVIEW_PADDING.repeat(PREVIEW_LENGTH - shown.length)
}

/**
 * Replaces each placeholder of the shell in one pass. The pass does not read
 * the inserted HTML, thus placeholder text in a value stays as it is.
 */
function fillShell(shell: string, html: Record<string, string>) {
  return shell.replaceAll(/%%[A-Z_]+%%/g, (placeholder) => html[placeholder] ?? placeholder)
}

/** Returns the HTML of a newsletter email. The preview and the send both call it. */
export function composeNewsletter(values: NewsletterEmailValues) {
  return fillShell(NEWSLETTER_SHELL, {
    [NEWSLETTER_PLACEHOLDERS.subject]: escapeHtml(values.subject),
    [NEWSLETTER_PLACEHOLDERS.previewText]: previewHtml(values.previewText),
    [NEWSLETTER_PLACEHOLDERS.body]: renderMarkdown(values.bodyMarkdown),
    [NEWSLETTER_PLACEHOLDERS.newsletterName]: escapeHtml(values.newsletterName),
    [NEWSLETTER_PLACEHOLDERS.postalAddress]: escapeLines(values.postalAddress),
    ...(values.unsubscribeUrl !== null && {
      [NEWSLETTER_PLACEHOLDERS.unsubscribeUrl]: escapeHtml(values.unsubscribeUrl),
    }),
  })
}

/** Sets the unsubscribe link of one recipient in an email that was composed with no link. */
export function fillUnsubscribeUrl(html: string, unsubscribeUrl: string) {
  return html.replaceAll(NEWSLETTER_PLACEHOLDERS.unsubscribeUrl, () => escapeHtml(unsubscribeUrl))
}

/** Returns the HTML of a confirmation email. */
export function composeConfirmation(values: ConfirmationEmailValues) {
  return fillShell(CONFIRMATION_SHELL, {
    [CONFIRMATION_PLACEHOLDERS.body]: renderMarkdown(values.bodyMarkdown),
    [CONFIRMATION_PLACEHOLDERS.newsletterName]: escapeHtml(values.newsletterName),
    [CONFIRMATION_PLACEHOLDERS.postalAddress]: escapeLines(values.postalAddress),
  })
}
