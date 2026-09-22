import { z } from 'zod'

import { subscriberStatus } from './enums/main.ts'
import { hasPlaceholder } from './shared/emails/confirmation_template.ts'

/**
 * An email address. The trim runs first, because an address with a space at
 * the end is not a valid email. 254 characters is the maximum length of an
 * address.
 */
export const emailSchema = z.string().trim().pipe(z.email().max(254))

/** The ID of a record. Each table uses a UUID. */
export const uuidSchema = z.uuid()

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

/** The save of a draft. A draft can be incomplete. The Markdown keeps its whitespace. */
export const draftSchema = z.object({
  subject: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value ?? ''),
  previewText: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value ?? ''),
  bodyMarkdown: z
    .string()
    .nullish()
    .transform((value) => value ?? ''),
  // Not draft data. The form gives these settings values to the email preview
  // as initial data, and a form accepts only the keys of its action input. The
  // form has no control for the key, thus a save does not send it.
  emailValues: z.unknown().optional(),
})

/** The Send dialog. It has no fields. The `id` param names the draft. */
export const confirmSendSchema = z.object({})

/** The Send test dialog. One address gets the saved draft. */
export const sendTestSchema = z.object({ email: emailSchema })

/** The Add subscriber form. */
export const createSubscriberSchema = z.object({
  email: emailSchema,
  name: z.string().trim().nullish(),
  status: z.enum(subscriberStatus.values).default('pending'),
})

/** The Edit subscriber form. */
export const updateSubscriberSchema = z.object({
  email: emailSchema,
  name: z.string().trim().nullish(),
  status: z.enum(subscriberStatus.values),
})

/** The Send confirmation action. It has no fields. The `id` param names the subscriber. */
export const sendConfirmationSchema = z.object({})

/** The public signup. */
export const subscribeSchema = z.object({ email: emailSchema })

/**
 * One event of an email, in the shape of the Resend webhook. The simulator
 * builds the same shape. The schema names only the values that the app reads,
 * and zod removes the others.
 *
 * The body has no ID of the event. Resend gives it in the `svix-id` header, so
 * the caller gives it to the ingest service as a separate value.
 */
export const providerEventSchema = z.object({
  /** For example `email.delivered`. The ingest service ignores a type that it does not know. */
  type: z.string(),
  created_at: z.iso.datetime(),
  data: z.object({
    /** The ID that the provider gave to the email. A delivery has it as `provider_message_id`. */
    email_id: z.string().min(1),
    /** Resend sends the tags as an object. A test send has `type: test`. */
    tags: z.record(z.string(), z.string()).optional(),
    bounce: z
      .object({
        /** `Permanent` is a hard bounce. Each other value is a soft bounce. */
        type: z.string(),
        subType: z.string().optional(),
        message: z.string().optional(),
      })
      .optional(),
    click: z.object({ link: z.string(), timestamp: z.iso.datetime() }).optional(),
    failed: z.object({ reason: z.string() }).optional(),
  }),
})

export type ProviderEvent = z.output<typeof providerEventSchema>
