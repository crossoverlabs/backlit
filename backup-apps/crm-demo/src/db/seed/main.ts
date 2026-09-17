import { sql } from 'drizzle-orm'
import { fakerEN_IN as faker } from '@faker-js/faker'

import { db } from '../client.ts'
import * as schema from '../schema/main.ts'
import { hashPassword } from '../../auth/password.ts'
import {
  facings,
  taskTitles,
  agentFixtures,
  areaFixtures,
  leadMessages,
  tagFixtures,
  priceBands,
  projectFixtures,
  offerConditions,
  viewingFeedback,
  lostReasonFixtures,
  activitySummaries,
  propertyDescriptions,
} from './fixtures/main.ts'
import { amenity, leadSource, propertyType } from '../../enums/main.ts'
import type { AreaTier, AreaFixture, ExtractEnumValue } from '../../types.ts'

/*
 * The seed. Every random choice goes through faker with a fixed seed, so
 * two runs produce the same database. Rows get their ids here, so later
 * rows can point at earlier ones without reading them back.
 */
faker.seed(20260903)

type PropertyTypeValue = ExtractEnumValue<typeof propertyType>
type ListingTypeValue = 'sale' | 'rent'

type AgentRow = typeof schema.agents.$inferInsert & { id: string }
type AreaRow = AreaFixture & { id: string }
type ContactRow = typeof schema.contacts.$inferInsert & {
  id: string
  createdAt: Date
}
type PropertyRow = typeof schema.properties.$inferInsert & {
  id: string
  listedAt: Date | null
  createdAt: Date
}
type DealRow = typeof schema.deals.$inferInsert & {
  id: string
  createdAt: Date
  stageChangedAt: Date
}
type LeadRow = typeof schema.leads.$inferInsert & {
  id: string
  createdAt: Date
}
type ViewingRow = typeof schema.viewings.$inferInsert & { id: string }
type ActivityRow = typeof schema.activities.$inferInsert
type TaskRow = typeof schema.tasks.$inferInsert & { id: string }
type NotificationRow = typeof schema.notifications.$inferInsert

const now = new Date()
const day = 24 * 60 * 60 * 1000

function id() {
  return crypto.randomUUID()
}

function pick<T>(items: readonly T[]): T {
  return faker.helpers.arrayElement(items)
}

function some<T>(items: readonly T[], count: { min: number; max: number }): T[] {
  return faker.helpers.arrayElements(items, count)
}

function weighted<T>(entries: readonly (readonly [T, number])[]): T {
  return faker.helpers.weightedArrayElement(entries.map(([value, weight]) => ({ value, weight })))
}

function chance(probability: number) {
  return faker.number.float({ min: 0, max: 1 }) < probability
}

function int(min: number, max: number) {
  return faker.number.int({ min, max })
}

function between(from: Date, to: Date) {
  return from >= to ? new Date(to) : faker.date.between({ from, to })
}

function daysAgo(days: number) {
  return new Date(now.getTime() - days * day)
}

function daysAhead(days: number) {
  return new Date(now.getTime() + days * day)
}

function todayAt(hour: number, minute = 0) {
  const date = new Date(now)
  date.setHours(hour, minute, 0, 0)
  return date
}

function roundTo(value: number, step: number) {
  return Math.round(value / step) * step
}

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

function phone() {
  return `+91${pick(['6', '7', '8', '9'])}${faker.string.numeric(9)}`
}

function fill(template: string, values: Record<string, string | number>) {
  return template.replaceAll(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))
}

async function insertAll<T extends Record<string, unknown>>(
  table: Parameters<typeof db.insert>[0],
  rows: T[]
) {
  for (let index = 0; index < rows.length; index += 500) {
    await db.insert(table).values(rows.slice(index, index + 500))
  }
}

/* Reset */

await db.execute(sql`
  truncate table notifications, activities, tasks, offers, deal_parties, viewings, deals,
    preferred_lead_areas, leads, property_media, properties, contact_tags,
    contacts, tags, lost_reasons, areas, agents
  restart identity cascade
`)

/* Reference tables */

/* Every seeded agent signs in with the same demo password. */
const passwordHash = await hashPassword('backlit@123')
const agents: AgentRow[] = agentFixtures.map((agent) => ({
  id: id(),
  ...agent,
  passwordHash,
}))
const admin = agents[0]!
const areas: AreaRow[] = areaFixtures.map((area) => ({ id: id(), ...area }))
const tags = tagFixtures.map((tag) => ({ id: id(), ...tag }))
const lostReasons = lostReasonFixtures.map((label) => ({ id: id(), label }))

await insertAll(schema.agents, agents)
await insertAll(
  schema.areas,
  areas.map(({ tier: _tier, pinCode: _pinCode, ...area }) => area)
)
await insertAll(schema.tags, tags)
await insertAll(schema.lostReasons, lostReasons)

const projectsByArea = Map.groupBy(projectFixtures, (project) => project.areaSlug)

/* Contacts */

const contacts: ContactRow[] = []
const contactTags: (typeof schema.contactTags.$inferInsert)[] = []

for (let index = 0; index < 2000; index++) {
  const company = chance(0.08)
  const firstName = faker.person.firstName()
  const lastName = faker.person.lastName()
  const area = pick(areas)
  const handle = `${firstName}.${lastName}${index}`.toLowerCase().replaceAll(/[^a-z0-9.]/g, '')

  const contact: ContactRow = {
    id: id(),
    kind: company ? 'company' : 'person',
    firstName,
    lastName,
    companyName: company ? faker.company.name() : null,
    email: chance(0.85) ? `${handle}@${pick(['gmail.com', 'outlook.com', 'yahoo.in'])}` : null,
    phone: phone(),
    secondaryPhone: chance(0.2) ? phone() : null,
    source: pick(leadSource.values),
    ownerAgentId: pick(agents).id,
    addressLine: `${int(1, 999)}, ${pick(['Block A', 'Block B', 'Block C', 'Block D', 'Tower 3', 'Tower 7'])}, ${area.name}`,
    city: 'Gurgaon',
    pinCode: area.pinCode,
    notes: chance(0.3) ? pick(activitySummaries.note) : null,
    createdAt: between(daysAgo(540), now),
    createdBy: pick(agents).id,
  }
  contacts.push(contact)

  for (const tag of some(tags, { min: 0, max: chance(0.3) ? 2 : 0 })) {
    contactTags.push({ contactId: contact.id, tagId: tag.id })
  }
}

await insertAll(schema.contacts, contacts)
await insertAll(schema.contactTags, contactTags)

/* Properties */

const typeWeights: Record<AreaTier, readonly (readonly [PropertyTypeValue, number])[]> = {
  premium: [
    ['apartment', 45],
    ['builder_floor', 25],
    ['house', 10],
    ['villa', 5],
    ['plot', 5],
    ['office', 5],
    ['retail', 3],
    ['townhouse', 2],
  ],
  mid: [
    ['apartment', 50],
    ['builder_floor', 25],
    ['house', 8],
    ['villa', 4],
    ['plot', 5],
    ['office', 4],
    ['retail', 4],
  ],
  emerging: [
    ['apartment', 60],
    ['builder_floor', 15],
    ['plot', 10],
    ['office', 5],
    ['retail', 5],
    ['warehouse', 5],
  ],
}

const residential: readonly PropertyTypeValue[] = [
  'apartment',
  'builder_floor',
  'house',
  'villa',
  'townhouse',
]

function bedroomsFor(type: PropertyTypeValue) {
  switch (type) {
    case 'apartment':
      return weighted([
        [1, 8],
        [2, 30],
        [3, 45],
        [4, 17],
      ] as const)
    case 'builder_floor':
      return weighted([
        [2, 20],
        [3, 55],
        [4, 25],
      ] as const)
    case 'house':
    case 'villa':
      return int(3, 6)
    case 'townhouse':
      return int(3, 4)
    default:
      return null
  }
}

function builtAreaFor(type: PropertyTypeValue, bedrooms: number | null) {
  if (type === 'plot') return null
  if (type === 'warehouse') return roundTo(int(5000, 30000), 500)
  if (type === 'office' || type === 'retail') return roundTo(int(500, 5000), 50)
  const ranges: Record<number, [number, number]> = {
    1: [650, 900],
    2: [1100, 1500],
    3: [1600, 2400],
    4: [2400, 4000],
  }
  const [min, max] = ranges[bedrooms ?? 3] ?? [4000, 7000]
  return roundTo(int(min, max), 10)
}

function priceFor(listing: ListingTypeValue, type: PropertyTypeValue, tier: AreaTier) {
  const band = priceBands[listing][type]?.[tier]
  if (band === undefined) return null
  const raw = int(band.min, band.max)
  return listing === 'sale' ? roundTo(raw, 100_000) : roundTo(raw, 1000)
}

const properties: PropertyRow[] = []
const propertyMedia: (typeof schema.propertyMedia.$inferInsert)[] = []
const ownersByProperty = new Map<string, string>()

for (let index = 0; index < 600; index++) {
  const area = pick(areas)
  const type = weighted(typeWeights[area.tier])
  const projects = (projectsByArea.get(area.slug) ?? []).filter((project) =>
    (project.propertyTypes as readonly string[]).includes(type)
  )
  const project = projects.length > 0 ? pick(projects) : null

  let listing: ListingTypeValue = type === 'plot' || chance(0.65) ? 'sale' : 'rent'
  let price = priceFor(listing, type, area.tier)
  if (price === null) {
    listing = 'sale'
    price = priceFor('sale', type, area.tier) ?? 10_000_000
  }

  const bedrooms = bedroomsFor(type)
  const builtAreaSqft = builtAreaFor(type, bedrooms)
  const plotAreaSqyd =
    type === 'plot' || type === 'house' || type === 'villa'
      ? roundTo(int(area.tier === 'premium' ? 300 : 180, 1000), 10)
      : null

  const status = weighted([
    ['active', 60],
    ['draft', 6],
    ['under_offer', 10],
    [listing === 'sale' ? 'sold' : 'let', 18],
    ['withdrawn', 6],
  ] as const)

  const createdAt = between(daysAgo(400), daysAgo(3))
  const listedAt =
    status === 'draft' ? null : between(createdAt, new Date(createdAt.getTime() + 7 * day))
  const reference = `GH-${String(index + 1).padStart(5, '0')}`
  const typeLabel = propertyType.label(type).toLowerCase()
  const place = project?.name ?? area.name

  const title =
    type === 'plot'
      ? `${plotAreaSqyd} sq yd plot in ${area.name}`
      : bedrooms === null
        ? `${builtAreaSqft} sq ft ${typeLabel} in ${place}`
        : `${bedrooms} BHK ${typeLabel} in ${place}`

  const addressLine = project
    ? `Tower ${pick(['A', 'B', 'C', 'D', 'E'])}, ${project.name}`
    : `${int(1, 999)}, Block ${pick(['A', 'B', 'C', 'D', 'J', 'K', 'M', 'P'])}, ${area.name}`

  const owner = chance(0.9) ? pick(contacts) : null

  const property: PropertyRow = {
    id: id(),
    reference,
    title,
    description: fill(pick(propertyDescriptions), {
      type: typeLabel,
      project: place,
      area: area.name,
      bedrooms: bedrooms ?? 3,
      facing: pick(facings),
    }),
    propertyType: type,
    listingType: listing,
    status,
    price,
    currency: 'INR',
    addressLine,
    areaId: area.id,
    city: 'Gurgaon',
    pinCode: area.pinCode,
    lat: area.lat + faker.number.float({ min: -0.008, max: 0.008 }),
    lng: area.lng + faker.number.float({ min: -0.008, max: 0.008 }),
    bedrooms,
    bathrooms: bedrooms === null ? null : Math.max(1, bedrooms - (chance(0.3) ? 1 : 0)),
    builtAreaSqft,
    plotAreaSqyd,
    floor: type === 'apartment' ? int(1, 20) : type === 'builder_floor' ? int(1, 4) : null,
    totalFloors: type === 'apartment' ? int(12, 30) : type === 'builder_floor' ? 4 : null,
    yearBuilt: type === 'plot' ? null : int(1995, 2024),
    furnishing: residential.includes(type)
      ? pick(['unfurnished', 'semi_furnished', 'furnished'] as const)
      : null,
    parkingSpaces: type === 'plot' ? 0 : int(0, 3),
    amenities: some(amenity.values, { min: 2, max: 6 }),
    ownerContactId: owner?.id ?? null,
    listingAgentId: pick(agents).id,
    listedAt,
    expiresAt: listedAt === null ? null : new Date(listedAt.getTime() + 90 * day),
    createdAt,
    createdBy: pick(agents).id,
  }
  properties.push(property)
  if (owner) ownersByProperty.set(property.id, owner.id)

  const photos = int(3, 8)
  for (let position = 0; position < photos; position++) {
    propertyMedia.push({
      propertyId: property.id,
      kind: 'photo',
      url: `https://picsum.photos/seed/${reference}-${position}/1200/800`,
      caption: position === 0 ? 'Front view' : null,
      position,
      isCover: position === 0,
      createdBy: property.listingAgentId,
      createdAt,
    })
  }
  if (chance(0.5)) {
    propertyMedia.push({
      propertyId: property.id,
      kind: 'floor_plan',
      url: `https://picsum.photos/seed/${reference}-plan/1200/800`,
      caption: 'Floor plan',
      position: photos,
      isCover: false,
      createdBy: property.listingAgentId,
      createdAt,
    })
  }
}

await insertAll(schema.properties, properties)
await insertAll(schema.propertyMedia, propertyMedia)

/* Deals */

const stageOrder = [
  'inquiry',
  'viewing',
  'offer',
  'negotiation',
  'agreement',
  'closed_won',
  'closed_lost',
] as const
type Stage = (typeof stageOrder)[number]

const deals: DealRow[] = []
const dealParties: (typeof schema.dealParties.$inferInsert)[] = []
const offers: (typeof schema.offers.$inferInsert)[] = []
const activities: ActivityRow[] = []
const openPairs = new Set<string>()

function stagesPassed(stage: Stage): Stage[] {
  if (stage === 'closed_lost') return ['inquiry', 'viewing', 'offer'].slice(0, int(1, 3)) as Stage[]
  return stageOrder.slice(0, stageOrder.indexOf(stage) + 1)
}

function addDeal(property: PropertyRow, stage: Stage) {
  let contact = pick(contacts)
  while (contact.id === property.ownerContactId || openPairs.has(`${property.id}:${contact.id}`)) {
    contact = pick(contacts)
  }
  if (stage !== 'closed_lost') openPairs.add(`${property.id}:${contact.id}`)

  const start = property.listedAt ?? property.createdAt
  const createdAt = between(start, daysAgo(1))
  const closed = stage === 'closed_won' || stage === 'closed_lost'
  const stageChangedAt = stage === 'inquiry' ? createdAt : between(createdAt, now)
  const agentId = chance(0.7) ? property.listingAgentId : pick(agents).id
  const price = property.price
  const agreedPrice =
    stage === 'agreement' || stage === 'closed_won'
      ? roundTo(
          price * faker.number.float({ min: 0.92, max: 1 }),
          property.listingType === 'sale' ? 100_000 : 1000
        )
      : null
  const commissionRate = property.listingType === 'sale' ? pick([1, 1.25, 1.5, 2]) : null
  const commissionAmount =
    agreedPrice === null
      ? null
      : property.listingType === 'sale'
        ? Math.round((agreedPrice * (commissionRate ?? 1)) / 100)
        : agreedPrice

  const deal: DealRow = {
    id: id(),
    reference: `DL-${String(deals.length + 1).padStart(5, '0')}`,
    propertyId: property.id,
    contactId: contact.id,
    agentId,
    stage,
    agreedPrice,
    currency: 'INR',
    commissionRate,
    commissionAmount,
    expectedCloseOn: closed ? null : isoDate(between(now, daysAhead(90))),
    closedOn: closed ? isoDate(stageChangedAt) : null,
    lostReasonId: stage === 'closed_lost' ? pick(lostReasons).id : null,
    lostNote: stage === 'closed_lost' && chance(0.4) ? pick(activitySummaries.note) : null,
    stageChangedAt,
    createdAt,
    createdBy: agentId,
  }
  deals.push(deal)

  dealParties.push({
    dealId: deal.id,
    contactId: contact.id,
    role: property.listingType === 'sale' ? 'buyer' : 'tenant',
  })
  const ownerId = ownersByProperty.get(property.id)
  if (ownerId) {
    dealParties.push({
      dealId: deal.id,
      contactId: ownerId,
      role: property.listingType === 'sale' ? 'seller' : 'landlord',
    })
  }
  if (chance(0.15)) {
    dealParties.push({
      dealId: deal.id,
      contactId: pick(contacts).id,
      role: 'lawyer',
    })
  }

  const passed = stagesPassed(stage)
  let previous: Stage | null = null
  let at = createdAt
  for (const step of passed) {
    if (previous !== null) {
      at = between(at, stageChangedAt)
      activities.push({
        kind: 'stage_change',
        dealId: deal.id,
        agentId,
        occurredAt: at,
        summary: `Stage changed from ${previous} to ${step}`,
      })
    }
    previous = step
  }
  if (stage === 'closed_lost') {
    activities.push({
      kind: 'stage_change',
      dealId: deal.id,
      agentId,
      occurredAt: stageChangedAt,
      summary: `Stage changed from ${previous} to closed_lost`,
    })
  }

  const hasOffers = passed.includes('offer') || (stage === 'closed_lost' && chance(0.5))
  if (hasOffers) {
    const unit = property.listingType === 'sale' ? 100_000 : 1000
    const first = roundTo(price * faker.number.float({ min: 0.85, max: 0.95 }), unit)
    const submittedAt = between(createdAt, stageChangedAt)
    const final = agreedPrice !== null
    const countered = passed.includes('negotiation') || stage === 'closed_lost'

    offers.push({
      dealId: deal.id,
      side: 'buyer',
      amount: first,
      currency: 'INR',
      status: countered ? 'countered' : 'submitted',
      submittedAt,
      expiresAt: new Date(submittedAt.getTime() + 7 * day),
      conditions: chance(0.6) ? pick(offerConditions) : null,
      respondedAt: countered ? between(submittedAt, stageChangedAt) : null,
      createdBy: agentId,
    })

    if (countered) {
      const counterAt = between(submittedAt, stageChangedAt)
      offers.push({
        dealId: deal.id,
        side: 'seller',
        amount: roundTo(price * faker.number.float({ min: 0.95, max: 1 }), unit),
        currency: 'INR',
        status: final ? 'rejected' : stage === 'closed_lost' ? 'rejected' : 'submitted',
        submittedAt: counterAt,
        expiresAt: new Date(counterAt.getTime() + 7 * day),
        conditions: null,
        respondedAt: final || stage === 'closed_lost' ? between(counterAt, stageChangedAt) : null,
        createdBy: agentId,
      })
    }

    if (final) {
      offers.push({
        dealId: deal.id,
        side: 'buyer',
        amount: agreedPrice,
        currency: 'INR',
        status: 'accepted',
        submittedAt: between(submittedAt, stageChangedAt),
        expiresAt: null,
        conditions: chance(0.5) ? pick(offerConditions) : null,
        respondedAt: stageChangedAt,
        createdBy: agentId,
      })
    }
  }

  return deal
}

for (const property of properties) {
  if (property.status === 'sold' || property.status === 'let') addDeal(property, 'closed_won')
  if (property.status === 'under_offer') addDeal(property, 'agreement')
}

const activeProperties = properties.filter((property) => property.status === 'active')
while (deals.length < 400) {
  const stage = weighted([
    ['inquiry', 25],
    ['viewing', 25],
    ['offer', 18],
    ['negotiation', 12],
    ['closed_lost', 20],
  ] as const)
  addDeal(pick(activeProperties), stage)
}

await insertAll(schema.deals, deals)
await insertAll(schema.dealParties, dealParties)
await insertAll(schema.offers, offers)

/* Leads */

const leads: LeadRow[] = []
const preferredLeadAreas: (typeof schema.preferredLeadAreas.$inferInsert)[] = []
const dealsForConversion = [...deals]

for (let index = 0; index < 1200; index++) {
  const intent = weighted([
    ['buy', 50],
    ['rent', 30],
    ['sell', 12],
    ['let', 8],
  ] as const)
  let status = weighted([
    ['new', 15],
    ['contacted', 25],
    ['qualified', 30],
    ['unqualified', 15],
    ['converted', 15],
  ] as const)

  const converted = status === 'converted' ? dealsForConversion.pop() : undefined
  if (status === 'converted' && converted === undefined) status = 'qualified'

  const seeking = intent === 'buy' || intent === 'rent'
  const listing: ListingTypeValue = intent === 'buy' || intent === 'sell' ? 'sale' : 'rent'
  const contact = converted
    ? contacts.find((row) => row.id === converted.contactId)!
    : pick(contacts)
  const inquiryProperty = converted
    ? properties.find((row) => row.id === converted.propertyId)!
    : seeking && chance(0.4)
      ? pick(activeProperties.filter((row) => row.listingType === listing))
      : null

  /*
   * The requirement follows the areas: a lead that wants DLF Phase 5 has a
   * DLF Phase 5 budget. An inquiry on a listing wants that listing's
   * locality, type, and price band, so the matching queries find it.
   */
  const anchorArea = inquiryProperty
    ? areas.find((row) => row.id === inquiryProperty.areaId)!
    : pick(areas)
  const preferred = seeking
    ? faker.helpers.uniqueArray(
        [
          anchorArea,
          ...some(
            areas.filter((row) => row.tier === anchorArea.tier),
            { min: 0, max: 2 }
          ),
        ],
        3
      )
    : []
  const type = !seeking
    ? null
    : inquiryProperty
      ? inquiryProperty.propertyType
      : weighted([
          ['apartment', 55],
          ['builder_floor', 25],
          ['house', 10],
          ['villa', 5],
          ['plot', 5],
        ] as const)
  const band = type === null ? undefined : priceBands[listing][type]?.[anchorArea.tier]
  const unit = listing === 'sale' ? 100_000 : 1000
  const budgetMin =
    band === undefined
      ? null
      : inquiryProperty
        ? roundTo(inquiryProperty.price * faker.number.float({ min: 0.8, max: 0.95 }), unit)
        : roundTo(int(band.min, band.min + (band.max - band.min) * 0.7), unit)
  const budgetMax =
    budgetMin === null
      ? null
      : roundTo(budgetMin * faker.number.float({ min: 1.2, max: 1.5 }), unit)

  const createdAt = converted
    ? between(new Date(converted.createdAt.getTime() - 20 * day), converted.createdAt)
    : between(daysAgo(365), status === 'new' ? daysAgo(0) : daysAgo(2))
  const source = pick(leadSource.values)
  const assignedAgentId = converted
    ? converted.agentId
    : status === 'new' && chance(0.4)
      ? null
      : pick(agents).id

  const lead: LeadRow = {
    id: id(),
    contactId: contact.id,
    intent,
    status,
    source,
    assignedAgentId,
    propertyType: type,
    bedroomsMin:
      type === null || type === 'plot'
        ? null
        : (inquiryProperty?.bedrooms ??
          weighted([
            [1, 10],
            [2, 35],
            [3, 45],
            [4, 10],
          ] as const)),
    budgetMin,
    budgetMax,
    currency: 'INR',
    message: chance(0.7) ? pick(leadMessages) : null,
    propertyId: inquiryProperty?.id ?? null,
    unqualifiedReason: status === 'unqualified' ? pick(lostReasonFixtures) : null,
    convertedDealId: converted?.id ?? null,
    createdAt,
    createdBy: assignedAgentId ?? admin.id,
  }
  leads.push(lead)

  for (const area of preferred) {
    preferredLeadAreas.push({ leadId: lead.id, areaId: area.id })
  }

  activities.push({
    kind: 'system',
    leadId: lead.id,
    agentId: assignedAgentId ?? admin.id,
    occurredAt: createdAt,
    summary: `Lead created from ${leadSource.label(source).toLowerCase()}`,
  })
}

await insertAll(schema.leads, leads)
await insertAll(schema.preferredLeadAreas, preferredLeadAreas)

/* Viewings */

const viewings: ViewingRow[] = []

function addViewing(
  property: PropertyRow,
  contactId: string,
  agentId: string,
  dealId: string | null,
  scheduledAt: Date,
  /* Today's viewings stay open whatever the clock says, so an agent can clear them. */
  keepOpen = false
) {
  const past = scheduledAt < now && !keepOpen
  const status = past
    ? weighted([
        ['completed', 75],
        ['cancelled', 15],
        ['no_show', 10],
      ] as const)
    : 'scheduled'
  const interest =
    status === 'completed'
      ? weighted([
          ['high', 30],
          ['medium', 45],
          ['low', 25],
        ] as const)
      : null

  viewings.push({
    id: id(),
    propertyId: property.id,
    contactId,
    agentId,
    dealId,
    scheduledAt,
    durationMinutes: pick([30, 45, 60]),
    status,
    interestLevel: interest,
    feedback: interest === null ? null : pick(viewingFeedback[interest]),
    cancelReason:
      status === 'cancelled'
        ? pick(['Client was travelling', 'Owner not available', 'Rescheduled on request'])
        : null,
    createdAt: new Date(scheduledAt.getTime() - int(1, 5) * day),
    createdBy: agentId,
  })
}

for (const deal of deals) {
  if (deal.stage === 'inquiry') continue
  const property = properties.find((row) => row.id === deal.propertyId)!
  const count = int(1, 2)
  for (let index = 0; index < count; index++) {
    addViewing(
      property,
      deal.contactId,
      deal.agentId,
      deal.id,
      between(deal.createdAt, deal.stageChangedAt)
    )
  }
}

/* Viewings today, half of them for the admin, so the dashboard has a morning to clear. */
for (let index = 0; index < 6; index++) {
  const property = pick(activeProperties)
  addViewing(
    property,
    pick(contacts).id,
    index < 3 ? admin.id : pick(agents).id,
    null,
    todayAt(10 + index, index % 2 === 0 ? 0 : 30),
    true
  )
}

while (viewings.length < 900) {
  const property = pick(activeProperties)
  const scheduledAt = chance(0.8)
    ? between(daysAgo(180), daysAgo(1))
    : between(daysAhead(1), daysAhead(14))
  scheduledAt.setHours(int(10, 18), pick([0, 30]), 0, 0)
  addViewing(
    property,
    pick(contacts).id,
    chance(0.6) ? property.listingAgentId : pick(agents).id,
    null,
    scheduledAt
  )
}

await insertAll(schema.viewings, viewings)

/* Activities */

const conversationKinds = [
  ['call', 40],
  ['email', 20],
  ['note', 25],
  ['meeting', 15],
] as const

function addConversation(
  subject: Pick<ActivityRow, 'contactId' | 'leadId' | 'propertyId' | 'dealId'>,
  agentId: string,
  from: Date
) {
  const kind = weighted(conversationKinds)
  activities.push({
    kind,
    ...subject,
    agentId,
    occurredAt: between(from, now),
    summary: pick(activitySummaries[kind]),
    outcome: kind === 'call' ? pick(['Answered', 'No answer', 'Busy, call later']) : null,
  })
}

for (const deal of deals) {
  for (let index = 0; index < 6; index++)
    addConversation({ dealId: deal.id }, deal.agentId, deal.createdAt)
}
for (const lead of leads) {
  for (let index = 0; index < 2; index++) {
    addConversation({ leadId: lead.id }, lead.assignedAgentId ?? admin.id, lead.createdAt)
  }
}
for (const contact of contacts) {
  if (chance(0.75))
    addConversation({ contactId: contact.id }, contact.ownerAgentId ?? admin.id, contact.createdAt)
}
for (const property of properties) {
  for (let index = 0; index < 2; index++) {
    addConversation({ propertyId: property.id }, property.listingAgentId, property.createdAt)
  }
}

await insertAll(schema.activities, activities)

/* Tasks */

const tasks: TaskRow[] = []

for (let index = 0; index < 500; index++) {
  const bucket = weighted([
    ['overdue', 15],
    ['today', 10],
    ['upcoming', 45],
    ['done', 30],
  ] as const)
  const assigneeId =
    (bucket === 'overdue' || bucket === 'today') && chance(0.4) ? admin.id : pick(agents).id
  const subjectKind = weighted([
    ['deal', 40],
    ['lead', 30],
    ['contact', 20],
    ['none', 10],
  ] as const)

  const dueAt =
    bucket === 'overdue'
      ? between(daysAgo(20), daysAgo(1))
      : bucket === 'today'
        ? todayAt(int(9, 18), pick([0, 30]))
        : bucket === 'upcoming'
          ? between(daysAhead(1), daysAhead(30))
          : between(daysAgo(60), daysAgo(1))

  tasks.push({
    id: id(),
    title: pick(taskTitles),
    description: chance(0.3) ? pick(activitySummaries.note) : null,
    dueAt,
    priority: weighted([
      ['low', 20],
      ['normal', 55],
      ['high', 25],
    ] as const),
    status: bucket === 'done' ? 'done' : 'open',
    assigneeId,
    dealId: subjectKind === 'deal' ? pick(deals).id : null,
    leadId: subjectKind === 'lead' ? pick(leads).id : null,
    contactId: subjectKind === 'contact' ? pick(contacts).id : null,
    completedAt: bucket === 'done' ? between(dueAt, now) : null,
    createdAt: new Date(dueAt.getTime() - int(1, 10) * day),
    createdBy: assigneeId,
  })
}

await insertAll(schema.tasks, tasks)

/* Notifications */

/*
 * Each agent gets a feed built from the rows above, so every notification
 * points at a real lead, deal, viewing, or task. The actor differs by kind:
 * another agent, the contact on the other side, or the system.
 */
const notifications: NotificationRow[] = []

function notify(
  recipient: AgentRow,
  row: Omit<NotificationRow, 'recipientAgentId' | 'createdAt' | 'readAt'>,
  around: Date
) {
  const createdAt = between(new Date(Math.max(around.getTime(), daysAgo(14).getTime())), now)
  notifications.push({
    recipientAgentId: recipient.id,
    ...row,
    createdAt,
    readAt: chance(0.35) ? between(createdAt, now) : null,
  })
}

function otherAgent(than: AgentRow) {
  let agent = pick(agents)
  while (agent.id === than.id) agent = pick(agents)
  return agent
}

const stageBefore: Record<Stage, Stage | null> = {
  inquiry: null,
  viewing: 'inquiry',
  offer: 'viewing',
  negotiation: 'offer',
  agreement: 'negotiation',
  closed_won: 'agreement',
  closed_lost: 'negotiation',
}

for (const agent of agents) {
  const mine = {
    leads: leads.filter((lead) => lead.assignedAgentId === agent.id),
    deals: deals.filter((deal) => deal.agentId === agent.id && deal.stage !== 'inquiry'),
    viewings: viewings.filter((viewing) => viewing.agentId === agent.id),
    tasks: tasks.filter((task) => task.assigneeId === agent.id),
  }

  for (const lead of some(mine.leads, { min: 3, max: 5 })) {
    notify(
      agent,
      {
        kind: 'lead_assigned',
        actorType: 'agent',
        actorId: admin.id === agent.id ? otherAgent(agent).id : admin.id,
        subjectType: 'lead',
        subjectId: lead.id,
        data: { source: lead.source, intent: lead.intent },
      },
      lead.createdAt
    )
  }

  for (const lead of some(
    mine.leads.filter((lead) => lead.message !== null),
    { min: 2, max: 4 }
  )) {
    notify(
      agent,
      {
        kind: 'lead_replied',
        actorType: 'contact',
        actorId: lead.contactId,
        subjectType: 'lead',
        subjectId: lead.id,
        data: { message: lead.message },
      },
      lead.createdAt
    )
  }

  for (const deal of some(mine.deals, { min: 3, max: 5 })) {
    notify(
      agent,
      {
        kind: 'deal_stage_changed',
        actorType: 'agent',
        actorId: otherAgent(agent).id,
        subjectType: 'deal',
        subjectId: deal.id,
        data: { from: stageBefore[deal.stage as Stage], to: deal.stage },
      },
      deal.stageChangedAt
    )
  }

  const myOffers = offers.filter(
    (offer) => offer.side === 'buyer' && mine.deals.some((deal) => deal.id === offer.dealId)
  )
  for (const offer of some(myOffers, { min: 2, max: 4 })) {
    const deal = deals.find((row) => row.id === offer.dealId)!
    notify(
      agent,
      {
        kind: 'offer_received',
        actorType: 'contact',
        actorId: deal.contactId,
        subjectType: 'deal',
        subjectId: deal.id,
        data: { amount: offer.amount, currency: offer.currency, status: offer.status },
      },
      offer.submittedAt ?? deal.stageChangedAt
    )
  }

  for (const viewing of some(
    mine.viewings.filter((row) => row.status === 'scheduled'),
    { min: 2, max: 4 }
  )) {
    notify(
      agent,
      {
        kind: 'viewing_scheduled',
        actorType: 'agent',
        actorId: viewing.createdBy === agent.id ? otherAgent(agent).id : viewing.createdBy!,
        subjectType: 'viewing',
        subjectId: viewing.id,
        data: { scheduledAt: viewing.scheduledAt.toISOString() },
      },
      viewing.createdAt!
    )
  }

  for (const viewing of some(
    mine.viewings.filter((row) => row.status === 'cancelled'),
    { min: 1, max: 3 }
  )) {
    notify(
      agent,
      {
        kind: 'viewing_cancelled',
        actorType: 'contact',
        actorId: viewing.contactId,
        subjectType: 'viewing',
        subjectId: viewing.id,
        data: { scheduledAt: viewing.scheduledAt.toISOString(), reason: viewing.cancelReason },
      },
      viewing.scheduledAt
    )
  }

  for (const task of some(
    mine.tasks.filter((row) => row.status === 'open'),
    { min: 2, max: 4 }
  )) {
    notify(
      agent,
      {
        kind: 'task_assigned',
        actorType: 'agent',
        actorId: admin.id === agent.id ? otherAgent(agent).id : admin.id,
        subjectType: 'task',
        subjectId: task.id,
        data: { dueAt: task.dueAt.toISOString(), priority: task.priority },
      },
      task.createdAt!
    )
  }

  for (const task of some(
    mine.tasks.filter((row) => row.status === 'open' && row.dueAt <= daysAhead(1)),
    { min: 1, max: 3 }
  )) {
    notify(
      agent,
      {
        kind: 'task_due',
        actorType: 'system',
        actorId: null,
        subjectType: 'task',
        subjectId: task.id,
        data: { dueAt: task.dueAt.toISOString() },
      },
      task.dueAt
    )
  }
}

await insertAll(schema.notifications, notifications)

console.log(
  [
    `Seeded ${agents.length} agents, ${areas.length} areas, ${tags.length} tags, ${lostReasons.length} lost reasons`,
    `${contacts.length} contacts, ${properties.length} properties, ${propertyMedia.length} media`,
    `${deals.length} deals, ${dealParties.length} parties, ${offers.length} offers`,
    `${leads.length} leads, ${viewings.length} viewings, ${activities.length} activities, ${tasks.length} tasks`,
    `${notifications.length} notifications`,
  ].join('\n')
)
process.exit(0)
