import { z } from 'zod'

import { emailSchema } from './shared.ts'
import { subscriberStatus } from '../enums/main.ts'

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
