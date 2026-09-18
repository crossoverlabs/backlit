import { z } from 'zod'

/**
 * An email address. The trim runs first, because an address with a space at
 * the end is not a valid email. 254 characters is the maximum length of an
 * address.
 */
export const emailSchema = z.string().trim().pipe(z.email().max(254))

/** The ID of a record. Each table uses a UUID. */
export const uuidSchema = z.uuid()
