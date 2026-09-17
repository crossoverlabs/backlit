import { pgEnum } from 'drizzle-orm/pg-core'

import {
  amenity,
  agentRole,
  dealStage,
  mediaKind,
  offerSide,
  partyRole,
  furnishing,
  leadIntent,
  leadSource,
  leadStatus,
  taskStatus,
  contactKind,
  listingType,
  offerStatus,
  actorType,
  subjectType,
  activityKind,
  propertyType,
  taskPriority,
  interestLevel,
  viewingStatus,
  propertyStatus,
  notificationKind,
} from '../../enums/main.ts'

/*
 * One Postgres enum for each domain enum. The name and the values come from
 * the domain enum, so the database and the interface cannot drift apart.
 */
export const agentRoleEnum = pgEnum(agentRole.name, agentRole.values)
export const contactKindEnum = pgEnum(contactKind.name, contactKind.values)
export const leadSourceEnum = pgEnum(leadSource.name, leadSource.values)
export const leadIntentEnum = pgEnum(leadIntent.name, leadIntent.values)
export const leadStatusEnum = pgEnum(leadStatus.name, leadStatus.values)
export const propertyTypeEnum = pgEnum(propertyType.name, propertyType.values)
export const listingTypeEnum = pgEnum(listingType.name, listingType.values)
export const propertyStatusEnum = pgEnum(propertyStatus.name, propertyStatus.values)
export const furnishingEnum = pgEnum(furnishing.name, furnishing.values)
export const amenityEnum = pgEnum(amenity.name, amenity.values)
export const mediaKindEnum = pgEnum(mediaKind.name, mediaKind.values)
export const dealStageEnum = pgEnum(dealStage.name, dealStage.values)
export const partyRoleEnum = pgEnum(partyRole.name, partyRole.values)
export const offerStatusEnum = pgEnum(offerStatus.name, offerStatus.values)
export const offerSideEnum = pgEnum(offerSide.name, offerSide.values)
export const viewingStatusEnum = pgEnum(viewingStatus.name, viewingStatus.values)
export const interestLevelEnum = pgEnum(interestLevel.name, interestLevel.values)
export const activityKindEnum = pgEnum(activityKind.name, activityKind.values)
export const taskPriorityEnum = pgEnum(taskPriority.name, taskPriority.values)
export const taskStatusEnum = pgEnum(taskStatus.name, taskStatus.values)
export const notificationKindEnum = pgEnum(notificationKind.name, notificationKind.values)
export const actorTypeEnum = pgEnum(actorType.name, actorType.values)
export const subjectTypeEnum = pgEnum(subjectType.name, subjectType.values)
