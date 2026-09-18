import { z } from 'zod'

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
