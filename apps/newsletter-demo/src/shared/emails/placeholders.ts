/**
 * The placeholders in the newsletter shell. The build gives each one to the
 * template as a prop value, and the compose module replaces each one.
 */
export const NEWSLETTER_PLACEHOLDERS = {
  subject: '%%SUBJECT%%',
  previewText: '%%PREVIEW_TEXT%%',
  body: '%%BODY%%',
  newsletterName: '%%NEWSLETTER_NAME%%',
  postalAddress: '%%POSTAL_ADDRESS%%',
  unsubscribeUrl: '%%UNSUBSCRIBE_URL%%',
} as const

/** The placeholders in the confirmation shell. */
export const CONFIRMATION_PLACEHOLDERS = {
  body: '%%BODY%%',
  newsletterName: '%%NEWSLETTER_NAME%%',
  postalAddress: '%%POSTAL_ADDRESS%%',
} as const
