import { createError } from '@poppinss/exception'

/**
 * Thrown when an email cannot have a from address, because the Sender settings
 * page is not saved. The editor must save the from name and the from email.
 */
export const E_SENDER_NOT_CONFIGURED = createError(
  'The Sender settings have no from name or no from email.',
  'E_SENDER_NOT_CONFIGURED'
)

/**
 * Thrown when Resend does not accept an email. The error that Resend returned
 * is the `cause`. Args fill the message: the kind of email.
 */
export const E_EMAIL_NOT_SENT = createError<[kind: string]>(
  'Resend did not accept the %s email.',
  'E_EMAIL_NOT_SENT'
)
