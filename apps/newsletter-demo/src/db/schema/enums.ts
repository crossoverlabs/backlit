import { pgEnum } from 'drizzle-orm/pg-core'

import {
  bounceType,
  deliveryEventType,
  deliveryProvider,
  deliveryStatus,
  newsletterStatus,
  subscriberSource,
  subscriberStatus,
} from '../../enums/main.ts'

export const newsletterStatusEnum = pgEnum(newsletterStatus.name, newsletterStatus.values)

export const subscriberStatusEnum = pgEnum(subscriberStatus.name, subscriberStatus.values)

export const subscriberSourceEnum = pgEnum(subscriberSource.name, subscriberSource.values)

export const deliveryProviderEnum = pgEnum(deliveryProvider.name, deliveryProvider.values)

export const deliveryStatusEnum = pgEnum(deliveryStatus.name, deliveryStatus.values)

export const bounceTypeEnum = pgEnum(bounceType.name, bounceType.values)

export const deliveryEventTypeEnum = pgEnum(deliveryEventType.name, deliveryEventType.values)
