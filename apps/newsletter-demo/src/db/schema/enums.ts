import { pgEnum } from 'drizzle-orm/pg-core'

import { newsletterStatus, subscriberStatus } from '../../enums/main.ts'

export const newsletterStatusEnum = pgEnum(newsletterStatus.name, newsletterStatus.values)

export const subscriberStatusEnum = pgEnum(subscriberStatus.name, subscriberStatus.values)
