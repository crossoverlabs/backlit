import { sql } from 'drizzle-orm'
import {
  date,
  text,
  uuid,
  index,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

import { agents } from './agents.ts'
import { contacts } from './contacts.ts'
import { properties } from './properties.ts'
import { lostReasons } from './lost_reasons.ts'
import { audit, money, currency } from './columns.ts'
import { dealStageEnum, offerSideEnum, partyRoleEnum, offerStatusEnum } from './enums.ts'

/**
 * One contact pursuing one property. The contact is the buyer or tenant;
 * the other parties are in `deal_parties`.
 */
export const deals = pgTable(
  'deals',
  {
    id: uuid().primaryKey().defaultRandom(),
    reference: text().notNull(),
    propertyId: uuid()
      .notNull()
      .references(() => properties.id),
    contactId: uuid()
      .notNull()
      .references(() => contacts.id),
    agentId: uuid()
      .notNull()
      .references(() => agents.id),
    stage: dealStageEnum().notNull().default('inquiry'),
    agreedPrice: money(),
    currency: currency(),
    commissionRate: numeric({ precision: 5, scale: 2, mode: 'number' }),
    commissionAmount: money(),
    expectedCloseOn: date({ mode: 'string' }),
    closedOn: date({ mode: 'string' }),
    lostReasonId: uuid().references(() => lostReasons.id),
    lostNote: text(),
    stageChangedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    ...audit(),
  },
  (t) => [
    uniqueIndex('deals_reference_idx').on(t.reference),
    // One open deal for one contact on one property. A lost deal can be reopened as a new one.
    uniqueIndex('deals_open_property_contact_idx')
      .on(t.propertyId, t.contactId)
      .where(sql`${t.stage} <> 'closed_lost'`),
    index('deals_stage_idx').on(t.stage),
    index('deals_agent_idx').on(t.agentId),
  ]
)

/** The people on a deal beside the buyer or tenant. */
export const dealParties = pgTable(
  'deal_parties',
  {
    id: uuid().primaryKey().defaultRandom(),
    dealId: uuid()
      .notNull()
      .references(() => deals.id, { onDelete: 'cascade' }),
    contactId: uuid()
      .notNull()
      .references(() => contacts.id),
    role: partyRoleEnum().notNull(),
  },
  (t) => [uniqueIndex('deal_parties_unique_idx').on(t.dealId, t.contactId, t.role)]
)

/** One offer or counter offer on a deal. The side says who made it. */
export const offers = pgTable(
  'offers',
  {
    id: uuid().primaryKey().defaultRandom(),
    dealId: uuid()
      .notNull()
      .references(() => deals.id, { onDelete: 'cascade' }),
    side: offerSideEnum().notNull(),
    amount: money().notNull(),
    currency: currency(),
    status: offerStatusEnum().notNull().default('submitted'),
    submittedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp({ withTimezone: true }),
    conditions: text(),
    respondedAt: timestamp({ withTimezone: true }),
    ...audit(),
  },
  (t) => [index('offers_deal_idx').on(t.dealId)]
)
