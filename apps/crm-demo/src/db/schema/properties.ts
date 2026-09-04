import { sql } from 'drizzle-orm'
import {
  char,
  text,
  uuid,
  index,
  boolean,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  doublePrecision,
} from 'drizzle-orm/pg-core'

import { areas } from './areas.ts'
import { agents } from './agents.ts'
import { contacts } from './contacts.ts'
import { audit, money, currency } from './columns.ts'
import {
  amenityEnum,
  mediaKindEnum,
  furnishingEnum,
  listingTypeEnum,
  propertyTypeEnum,
  propertyStatusEnum,
} from './enums.ts'

/** A listing in the inventory, for sale or for rent. */
export const properties = pgTable(
  'properties',
  {
    id: uuid().primaryKey().defaultRandom(),
    reference: text().notNull(),
    title: text().notNull(),
    description: text(),
    propertyType: propertyTypeEnum().notNull(),
    listingType: listingTypeEnum().notNull(),
    status: propertyStatusEnum().notNull().default('draft'),
    price: money().notNull(),
    currency: currency(),
    addressLine: text().notNull(),
    areaId: uuid()
      .notNull()
      .references(() => areas.id),
    city: text().notNull().default('Gurgaon'),
    pinCode: char({ length: 6 }),
    lat: doublePrecision(),
    lng: doublePrecision(),
    bedrooms: integer(),
    bathrooms: integer(),
    builtAreaSqft: integer(),
    plotAreaSqyd: integer(),
    floor: integer(),
    totalFloors: integer(),
    yearBuilt: integer(),
    furnishing: furnishingEnum(),
    parkingSpaces: integer().notNull().default(0),
    amenities: amenityEnum().array().notNull().default([]),
    ownerContactId: uuid().references(() => contacts.id),
    listingAgentId: uuid()
      .notNull()
      .references(() => agents.id),
    listedAt: timestamp({ withTimezone: true }),
    expiresAt: timestamp({ withTimezone: true }),
    archivedAt: timestamp({ withTimezone: true }),
    ...audit(),
  },
  (t) => [
    uniqueIndex('properties_reference_idx').on(t.reference),
    index('properties_status_idx').on(t.status),
    index('properties_listing_type_idx').on(t.listingType),
    index('properties_area_idx').on(t.areaId),
    index('properties_price_idx').on(t.price),
    index('properties_listing_agent_idx').on(t.listingAgentId),
    index('properties_search_trgm_idx').using(
      'gin',
      sql`(${t.reference} || ' ' || ${t.title} || ' ' || ${t.addressLine}) gin_trgm_ops`
    ),
  ]
)

/** A photo, floor plan, or document of one property. */
export const propertyMedia = pgTable(
  'property_media',
  {
    id: uuid().primaryKey().defaultRandom(),
    propertyId: uuid()
      .notNull()
      .references(() => properties.id, { onDelete: 'cascade' }),
    kind: mediaKindEnum().notNull().default('photo'),
    url: text().notNull(),
    caption: text(),
    position: integer().notNull().default(0),
    isCover: boolean().notNull().default(false),
    createdBy: uuid().references(() => agents.id),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('property_media_property_idx').on(t.propertyId, t.position)]
)
