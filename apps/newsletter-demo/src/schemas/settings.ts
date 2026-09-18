import { z } from 'zod'

import { emailSchema } from './shared.ts'
import { hasPlaceholder } from '../shared/emails/confirmation_template.ts'

/** The Newsletter settings page. */
export const newsletterSettingsSchema = z.object({
  newsletterName: z.string().trim().min(1),
  postalAddress: z.string().trim().nullish(),
})

/** The Sender settings page. */
export const senderSettingsSchema = z.object({
  fromName: z.string().trim().min(1),
  fromEmail: emailSchema,
  replyToEmail: emailSchema.nullish(),
})

/**
 * The Confirmation email settings page. A subscriber cannot confirm without the
 * link, thus the body must contain its placeholder. The Markdown keeps its
 * whitespace.
 */
export const confirmationSettingsSchema = z.object({
  confirmationSubject: z.string().trim().min(1),
  confirmationBody: z
    .string()
    .refine(
      (body) => hasPlaceholder(body, 'confirm_url'),
      'The body must contain {{confirm_url}}.'
    ),
  // Not a setting. The form gives the newsletter name and the postal address to
  // the email preview as initial data, and a form accepts only the keys of its
  // action input. The form has no control for the key, thus a save does not
  // send it.
  emailValues: z.unknown().optional(),
})

/** The Team addresses settings page. Each row of the repeater is one address. */
export const teamSettingsSchema = z.object({
  teamEmails: z.array(z.object({ email: emailSchema })),
})
