import { z } from 'zod'

import { emailSchema } from './shared.ts'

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
